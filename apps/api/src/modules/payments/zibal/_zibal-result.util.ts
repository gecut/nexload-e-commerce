import { match } from "ts-pattern";

import type { VerifyResult } from "@nexload-sdk/payment";

import { money } from "@nexload-sdk/persian";

export const ZIBAL_MIN_RIAL = 1_000;
export const ZIBAL_MAX_RIAL = 4_000_000_000;

const ZIBAL_VERIFIED = 100;
const ZIBAL_ALREADY_VERIFIED = 201;
const ZIBAL_NOT_PAID = 202;

type ZibalBody = Record<string, unknown>;

/** Error whose message is its code: a response body never reaches a message or a log. */
export class ZibalError extends Error {
  readonly code: string;

  constructor (code: string) {
    super(code);
    this.name = "ZibalError";
    this.code = code;
  }
}

export function asZibalBody (body: unknown): ZibalBody {
  if (body === null || typeof body !== "object" || Array.isArray(body)) throw new ZibalError("ZIBAL_RESPONSE_INVALID");

  return body as ZibalBody;
}

export function zibalInteger (body: ZibalBody, key: string): number | null {
  const value = body[key];

  return typeof value === "number" && Number.isSafeInteger(value) ? value : null;
}

function requiredResult (body: ZibalBody): number {
  const result = zibalInteger(body, "result");

  if (result === null) throw new ZibalError("ZIBAL_RESPONSE_INVALID");

  return result;
}

function extras (body: ZibalBody): Pick<VerifyResult, "cardMasked" | "refNumber"> {
  const { cardNumber, refNumber } = body;

  return {
    ...typeof cardNumber === "string" && cardNumber !== "" ? { cardMasked: cardNumber } : {},
    ...typeof refNumber === "string" || typeof refNumber === "number" ? { refNumber: String(refNumber) } : {},
  };
}

/** Zibal documents the amount without a condition; a success without a safe integer cannot be checked, so it stays retryable. */
function captured (body: ZibalBody, status: "already-verified" | "paid"): VerifyResult {
  const amount = zibalInteger(body, "amount");

  if (amount === null || amount < 1) return { status: "retryable" };

  return { ...extras(body), status, verifiedAmount: money(amount, "IRR") };
}

function byZibalStatus (status: number | null): VerifyResult {
  return match(status)
    .with(3, () => ({ status: "cancelled" }) satisfies VerifyResult)
    .with(-1, () => ({ status: "pending" }) satisfies VerifyResult)
    // Open input: Zibal has more than a dozen failure statuses and may add more; each one is a final failure.
    .otherwise((other) => ({ failureCode: `ZIBAL_STATUS_${other ?? "NONE"}`, status: "failed" }) satisfies VerifyResult);
}

/** Reads a `/v1/verify` answer (docs/operations/PAYMENTS.md section 1). */
export function interpretZibalVerify (body: unknown): VerifyResult {
  const parsed = asZibalBody(body);
  const result = requiredResult(parsed);

  return match(result)
    .with(ZIBAL_VERIFIED, () => captured(parsed, "paid"))
    .with(ZIBAL_ALREADY_VERIFIED, () => captured(parsed, "already-verified"))
    .with(ZIBAL_NOT_PAID, () => ({ ...extras(parsed), ...byZibalStatus(zibalInteger(parsed, "status")) }) as VerifyResult)
    // Open input: 102-104, 115, 203 and any code Zibal adds are refusals the caller must see.
    .otherwise((code) => {
      throw new ZibalError(`ZIBAL_VERIFY_${code}`);
    });
}

/**
 * Reads a `/v1/inquiry` answer. Status 2 (paid, not verified) answers `"verify"`: only `verify`
 * settles the payment, so the caller runs it.
 */
export function interpretZibalInquiryStatus (body: unknown): VerifyResult | "verify" {
  const parsed = asZibalBody(body);
  const result = requiredResult(parsed);

  if (result !== ZIBAL_VERIFIED) throw new ZibalError(`ZIBAL_INQUIRY_${result}`);

  // A final `failed` needs a status; without one the answer is malformed and the payment worker retries.
  if (zibalInteger(parsed, "status") === null) throw new ZibalError("ZIBAL_RESPONSE_INVALID");

  return match(zibalInteger(parsed, "status"))
    .with(1, () => captured(parsed, "already-verified"))
    .with(2, () => "verify" as const)
    // Open input: -1, 3 and every failure status share the verify mapping.
    .otherwise(() => byZibalStatus(zibalInteger(parsed, "status")));
}

export function assertZibalAmount (rial: number): void {
  if (!Number.isSafeInteger(rial) || rial < ZIBAL_MIN_RIAL || rial > ZIBAL_MAX_RIAL) throw new ZibalError("ZIBAL_AMOUNT_OUT_OF_RANGE");
}

/** Keeps `result`, `status`, `refNumber` and the masked `cardNumber`; never the merchant. */
export function redactZibal (raw: unknown): Record<string, unknown> {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return {};

  const source = raw as ZibalBody;

  return Object.fromEntries(["result", "status", "refNumber", "cardNumber"].filter((key) => key in source).map((key) => [key, source[key]]));
}
