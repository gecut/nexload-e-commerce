import type { SmsTokens } from "@repo/schema/notifications/sms-template";

import { match } from "ts-pattern";
import { z } from "zod";

import { normalizeIranMobile } from "@nexload-sdk/persian/mobile";

import { currentCmsLogger } from "../../shared/lib/logging.service";

export type SmsSendResult =
  | { kind: "sent"; messageId: string }
  | { code: number; kind: "refused" }
  | { kind: "unreachable" }
  | { kind: "uncertain" };

const DEFAULT_BASE_URL = "https://api.kavenegar.com";
const PROVIDER = "kavenegar";
const REQUEST_TIMEOUT_MS = 5_000;
// Order of the optional tokens in the form body; fixed so the body is deterministic.
const EXTRA_TOKEN_KEYS = ["token2", "token3", "token10", "token20"] as const;

const providerStatusSchema = z.object({ return: z.object({ status: z.number().int(), }), });
const lookupEntrySchema = z.object({ messageid: z.union([z.number(), z.string().min(1)]), });
const lookupSentSchema = z.object({
  // verify/lookup answers with one object (Node README sample); sms/send style answers use an array. See docs/operations/SMS.md.
  entries: z.union([lookupEntrySchema, z.array(lookupEntrySchema).min(1)]),
  return: z.object({ status: z.literal(200), }),
});
const creditSchema = z.object({
  entries: z.object({ remaincredit: z.number(), }),
  return: z.object({ status: z.literal(200), }),
});

// The key is a path segment of every provider URL: never log or rethrow anything that holds it.
function providerUrl(baseUrl: string, apiKey: string, path: string): string {
  return `${baseUrl.replace(/\/+$/u, "")}/v1/${encodeURIComponent(apiKey)}/${path}`;
}

export function buildLookupRequest(input: {
  apiKey: string
  baseUrl?: string
  receptor: string
  template: string
  tokens: SmsTokens
}): { body: URLSearchParams; url: string } {
  const receptor = normalizeIranMobile(input.receptor);

  if (!receptor) throw new Error("SMS_RECEPTOR_INVALID");
  const body = new URLSearchParams({
    receptor,
    template: input.template,
    token: input.tokens.token,
  });

  for (const key of EXTRA_TOKEN_KEYS) {
    const value = input.tokens[key];

    if (value !== undefined) body.append(key, value);
  }

  return {
    body,
    url: providerUrl(input.baseUrl ?? DEFAULT_BASE_URL, input.apiKey, "verify/lookup.json"),
  };
}

/**
 * 5xx means the request may not have reached the provider (retryable); any other answer with
 * an error code is final; a 2xx answer that cannot be read leaves the send state unknown.
 */
export function interpretLookupResponse(httpStatus: number, json: unknown): SmsSendResult {
  if (httpStatus >= 500) return { kind: "unreachable", };
  const providerStatus = providerStatusSchema.safeParse(json);

  if (httpStatus >= 200 && httpStatus < 300) {
    const sent = lookupSentSchema.safeParse(json);

    if (sent.success) {
      const entry = Array.isArray(sent.data.entries) ? sent.data.entries[0] : sent.data.entries;

      return { kind: "sent", messageId: String(entry?.messageid), };
    }
    if (providerStatus.success && providerStatus.data.return.status !== 200) {
      return { code: providerStatus.data.return.status, kind: "refused", };
    }

    return { kind: "uncertain", };
  }

  return {
    code: providerStatus.success ? providerStatus.data.return.status : httpStatus,
    kind: "refused",
  };
}

// A rejection that is not a plain network failure may have reached the provider: never resend it.
function rejectionResult(error: unknown): SmsSendResult {
  return error instanceof Error && error.name === "TypeError"
    ? { kind: "unreachable", }
    : { kind: "uncertain", };
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();

  try {
    return JSON.parse(text) as unknown;
  } catch {
    // An unparsable body is classified by its HTTP status alone.
    return undefined;
  }
}

// The provider has answered once a Response exists: a body read failure (dropped connection,
// timeout) must never become `unreachable` for a 2xx/4xx answer, or a retry could resend the SMS.
async function readLookupResponse(response: Response): Promise<SmsSendResult> {
  let json: unknown;

  try {
    json = await readJson(response);
  } catch {
    // The error is not logged: it can carry the URL, which holds the key.
    return response.status >= 500 ? interpretLookupResponse(response.status, undefined) : { kind: "uncertain", };
  }

  return interpretLookupResponse(response.status, json);
}

/**
 * The log level and outcome of one provider answer: only `sent` is a success; `unreachable` is retried,
 * a refused or uncertain send is final.
 */
export function providerResponseLog(
  result: SmsSendResult,
): { level: "info" | "warn"; outcome: "failure" | "retry" | "success" } {
  return match(result)
    .with({ kind: "sent", }, () => ({ level: "info" as const, outcome: "success" as const, }))
    .with({ kind: "unreachable", }, () => ({ level: "warn" as const, outcome: "retry" as const, }))
    .with({ kind: "refused", }, { kind: "uncertain", }, () => ({ level: "warn" as const, outcome: "failure" as const, }))
    .exhaustive();
}

// `baseUrl` is a test seam (a loopback fake provider); production always uses the fixed provider host.
export async function sendLookup(
  input: { apiKey: string; receptor: string; template: string; tokens: SmsTokens },
  fetchImplementation: typeof fetch = fetch,
  options: { baseUrl?: string } = {},
): Promise<SmsSendResult> {
  const request = buildLookupRequest({ ...input, baseUrl: options.baseUrl, });
  const startedAt = Date.now();
  let result: SmsSendResult;

  try {
    const response = await fetchImplementation(request.url, {
      body: request.body,
      method: "POST",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    // Only a rejection of the fetch itself goes through rejectionResult; readLookupResponse never throws.
    result = await readLookupResponse(response);
  } catch (error) {
    // The error is not logged or rethrown: it can carry the URL, which holds the key.
    result = rejectionResult(error);
  }
  const { level, outcome, } = providerResponseLog(result);

  currentCmsLogger("provider")[level](
    {
      durationMs: Math.max(0, Date.now() - startedAt),
      event: "sms.provider.responded",
      outcome,
      provider: PROVIDER,
      resultKind: result.kind,
      template: input.template,
    },
    "SMS provider responded",
  );

  return result;
}

export async function fetchCredit(
  apiKey: string,
  fetchImplementation: typeof fetch = fetch,
  options: { baseUrl?: string } = {},
): Promise<number | null> {
  const startedAt = Date.now();
  let credit: number | null = null;

  try {
    const response = await fetchImplementation(
      providerUrl(options.baseUrl ?? DEFAULT_BASE_URL, apiKey, "account/info.json"),
      { method: "POST", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), },
    );
    const parsed = creditSchema.safeParse(response.ok ? await readJson(response) : undefined);

    credit = parsed.success ? parsed.data.entries.remaincredit : null;
  } catch {
    // The error is not logged: it can carry the URL, which holds the key. Credit is unknown.
    credit = null;
  }
  currentCmsLogger("provider")[credit === null ? "warn" : "info"](
    {
      durationMs: Math.max(0, Date.now() - startedAt),
      event: "sms.credit.fetched",
      outcome: credit === null ? "failure" : "success",
      provider: PROVIDER,
    },
    "SMS provider credit fetched",
  );

  return credit;
}
