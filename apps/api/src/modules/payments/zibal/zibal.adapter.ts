import { zibalDescriptor } from "@repo/contracts/payment-descriptors";

import type { AdapterContext, ParsedCallback, PaymentAdapter, VerifyResult } from "@nexload-sdk/payment";

import { defineAdapter } from "@nexload-sdk/payment";
import { convertMoney } from "@nexload-sdk/persian";

import {
  assertZibalAmount,
  asZibalBody,
  interpretZibalInquiryStatus,
  interpretZibalVerify,
  redactZibal,
  ZibalError,
  zibalInteger,
} from "./_zibal-result.util";

const BASE_URL = "https://gateway.zibal.ir";
const SANDBOX_MERCHANT = "zibal";

type ZibalContext = AdapterContext<typeof zibalDescriptor.credentials>;

function merchantOf (ctx: ZibalContext): string {
  return ctx.mode === "sandbox" ? SANDBOX_MERCHANT : ctx.credentials.merchant;
}

async function postZibal (ctx: ZibalContext, path: string, payload: Record<string, unknown>): Promise<unknown> {
  const response = await ctx.fetch(`${BASE_URL}${path}`, {
    body: JSON.stringify(payload),
    headers: { "content-type": "application/json" },
    method: "POST",
    signal: ctx.signal,
  });

  if (!response.ok) throw new ZibalError(`ZIBAL_HTTP_${response.status}`);

  try {
    return await response.json();
  } catch {
    // The body is dropped on purpose: it is not logged and not quoted.
    throw new ZibalError("ZIBAL_RESPONSE_INVALID");
  }
}

function trackIdOf (ctx: ZibalContext): number {
  const trackId = Number(ctx.attempt.authority);

  if (!Number.isSafeInteger(trackId) || trackId < 1) throw new ZibalError("ZIBAL_TRACK_ID_INVALID");

  return trackId;
}

async function request (ctx: ZibalContext) {
  // The invoice arrives in the shop unit (Toman); this is the only Rial conversion.
  const rial = convertMoney(ctx.amount, "IRR").amount;

  assertZibalAmount(rial);

  const body = asZibalBody(await postZibal(ctx, "/v1/request", {
    amount: rial,
    callbackUrl: ctx.callbackUrl,
    merchant: merchantOf(ctx),
    orderId: ctx.attempt.id,
  }));
  const result = zibalInteger(body, "result");
  const trackId = zibalInteger(body, "trackId");

  if (result === null) throw new ZibalError("ZIBAL_RESPONSE_INVALID");
  if (result !== 100) throw new ZibalError(`ZIBAL_REQUEST_${result}`);
  if (trackId === null || trackId < 1) throw new ZibalError("ZIBAL_RESPONSE_INVALID");

  return {
    authority: String(trackId),
    redirect: { method: "GET" as const, url: `${BASE_URL}/start/${trackId}` },
  };
}

async function verify (ctx: ZibalContext): Promise<VerifyResult> {
  const body = await postZibal(ctx, "/v1/verify", { merchant: merchantOf(ctx), trackId: trackIdOf(ctx) });
  const result = interpretZibalVerify(body);

  return { ...result, providerData: redactZibal(body) } as VerifyResult;
}

async function inquiry (ctx: ZibalContext): Promise<VerifyResult> {
  const body = await postZibal(ctx, "/v1/inquiry", { merchant: merchantOf(ctx), trackId: trackIdOf(ctx) });
  const outcome = interpretZibalInquiryStatus(body);

  return outcome === "verify" ? verify(ctx) : outcome;
}

async function readParams (incoming: Request): Promise<URLSearchParams> {
  const params = new URL(incoming.url).searchParams;

  if (incoming.method.toUpperCase() !== "POST") return params;

  const form = new URLSearchParams(await incoming.text());

  for (const [key, value] of form) if (!params.has(key)) params.set(key, value);

  return params;
}

async function parseCallback (incoming: Request): Promise<ParsedCallback> {
  const params = await readParams(incoming);
  const trackId = params.get("trackId");
  const outcomeHint: ParsedCallback["outcomeHint"] = params.get("success") === "1" ? "success" : params.get("status") === "3" ? "cancelled" : "failed";

  return trackId ? { authority: trackId, outcomeHint } : { outcomeHint };
}

export const zibalAdapter: PaymentAdapter<typeof zibalDescriptor.credentials> = defineAdapter(zibalDescriptor, {
  inquiry,
  parseCallback,
  redact: redactZibal,
  request,
  verify,
});
