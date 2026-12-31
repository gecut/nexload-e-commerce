import { writeSuccess, writeWarn } from "@repo/observability";
import * as z from "zod";

import type { Opener } from "@nexload-sdk/seal/open";
import type { SmsCmsClient } from "@nexload-sdk/sms/server";

import { createOpener } from "@nexload-sdk/seal/open";
import { SMS_SEAL_PURPOSE } from "@nexload-sdk/sms";

import { cms as shopCms } from "../../shared/lib/cms.adapter";
import { apiEnv } from "../../shared/lib/env.constants";
import { currentLogger, withApiJobLogging } from "../../shared/lib/logging.service";
import { smsCmsClient } from "./_cms.adapter";

const KAVENEGAR_BASE_URL = "https://api.kavenegar.com";
const REQUEST_TIMEOUT_MS = 5_000;

const credentialsSchema = z.object({ apiKey: z.string().min(1), });
const creditResponseSchema = z.object({
  entries: z.object({ remaincredit: z.number(), }),
  return: z.object({ status: z.literal(200), }),
});

type ShopCms = {
  operations: {
    sms: { recordCredit(input: { credit: number | null; readAt: string }): Promise<{ ok: true }> }
  }
};

type CreditFetch = (input: string, init?: RequestInit) => Promise<Response>;

type CreditDeps = {
  cms: ShopCms
  fetch: CreditFetch
  opener: Opener
  smsCms: SmsCmsClient
};

/**
 * Only the error's name, code and status. The Kavenegar key is a path segment of the request URL, so the message
 * of a fetch error may hold it: it is never logged.
 */
function safeErrorFields(error: unknown): { errorCode?: string; errorName: string; errorStatus?: number } {
  if (typeof error !== "object" || error === null) return { errorName: "UnknownError", };
  const { code, name, status, } = error as { code?: unknown; name?: unknown; status?: unknown };

  return {
    errorName: typeof name === "string" ? name : "UnknownError",
    ...(typeof code === "string" ? { errorCode: code, } : {}),
    ...(typeof status === "number" ? { errorStatus: status, } : {}),
  };
}

/**
 * Reads the remaining Kavenegar credit with the active provider's sealed key. `null`: the read failed.
 * `undefined`: nothing to read (the active provider is not Kavenegar, or there is none).
 */
export async function readKavenegarCredit(
  deps: Pick<CreditDeps, "fetch" | "opener"> & { cms: SmsCmsClient },
): Promise<number | null | undefined> {
  const logger = currentLogger("sms-credit");
  let provider;

  try {
    provider = await deps.cms.sms.getActiveProvider({});
  } catch (error) {
    writeWarn(
      logger, { event: "sms.credit.no_provider", outcome: "failure", ...safeErrorFields(error), },
      "SMS credit not read: no active provider",
    );

    return undefined;
  }
  if (provider.providerType !== "kavenegar") return undefined;
  const startedAt = Date.now();

  try {
    const { apiKey, } = credentialsSchema.parse(await deps.opener.open(provider.sealedCredentials));
    const response = await deps.fetch(
      `${KAVENEGAR_BASE_URL}/v1/${encodeURIComponent(apiKey)}/account/info.json`,
      { method: "POST", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), },
    );
    const parsed = creditResponseSchema.safeParse(response.ok ? await response.json() : undefined);

    if (!parsed.success) {
      writeWarn(
        logger,
        {
          durationMs: Math.max(0, Date.now() - startedAt),
          event: "sms.credit.refused",
          outcome: "failure",
          status: response.status,
        },
        "SMS provider did not return a credit",
      );

      return null;
    }

    return parsed.data.entries.remaincredit;
  } catch (error) {
    writeWarn(
      logger,
      {
        durationMs: Math.max(0, Date.now() - startedAt),
        event: "sms.credit.read_failed",
        outcome: "failure",
        ...safeErrorFields(error),
      },
      "SMS provider credit could not be read",
    );

    return null;
  }
}

/** One pass: reads the credit and stores the snapshot in CMS. Never throws. */
export async function runCreditOnce(deps: CreditDeps): Promise<void> {
  const logger = currentLogger("sms-credit");
  const credit = await readKavenegarCredit({ cms: deps.smsCms, fetch: deps.fetch, opener: deps.opener, });

  if (credit === undefined) return;
  try {
    await deps.cms.operations.sms.recordCredit({ credit, readAt: new Date().toISOString(), });
    writeSuccess(
      logger, { event: "sms.credit.recorded", known: credit !== null, outcome: "success", }, "SMS credit recorded",
    );
  } catch (error) {
    writeWarn(
      logger, { event: "sms.credit.record_failed", outcome: "failure", ...safeErrorFields(error), },
      "SMS credit could not be recorded in CMS",
    );
  }
}

/**
 * Reads the provider credit every `intervalMs` and stores it in CMS; a tick is skipped while the previous one runs.
 * `stop()` ends the schedule and resolves once the tick in flight, if any, has finished.
 */
export function startCreditJob(options: { deps?: CreditDeps; intervalMs: number }): { stop(): Promise<void> } {
  const deps: CreditDeps = options.deps ?? {
    cms: shopCms,
    fetch: (input, init) => globalThis.fetch(input, init),
    opener: createOpener({ privateKeys: [apiEnv.sealPrivateKey], purpose: SMS_SEAL_PURPOSE, }),
    smsCms: smsCmsClient,
  };
  let inFlight: Promise<void> | null = null;
  const tick = () => {
    if (inFlight) return;
    inFlight = withApiJobLogging("sms-credit", () => runCreditOnce(deps)).finally(() => {
      inFlight = null;
    });
  };
  const timer = setInterval(tick, options.intervalMs);

  // The first read does not wait a whole interval, so the admin sees a value soon after a deploy.
  tick();

  return {
    stop: async () => {
      clearInterval(timer);
      await inFlight;
    },
  };
}
