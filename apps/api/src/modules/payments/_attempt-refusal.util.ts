import { match, P } from "ts-pattern";

import { isPaymentError } from "@nexload-sdk/payment";

/**
 * The API error a payment SDK refusal answers `POST /payments/attempts` with, or null when the error is not a
 * refusal the customer can act on (a gateway or configuration failure): that one passes unchanged.
 */
export function attemptRefusalCode (error: unknown): "CONFLICT" | "FORBIDDEN" | null {
  if (!isPaymentError(error)) return null;

  return match(error.code)
    .with(
      "NOT_OWNER", () => "FORBIDDEN" as const
    )
    .with(
      P.union(
        "INVOICE_NOT_OPEN",
        "INVOICE_EXPIRED",
        "METHOD_UNAVAILABLE",
        "PRICE_CHANGED",
        "IDEMPOTENCY_CONFLICT",
        "REVIEW_PENDING",
        "VERIFICATION_IN_PROGRESS",
        "INVALID_TRANSITION",
        "ATTEMPT_NOT_FOUND"
      ), () => "CONFLICT" as const
    )
    .with(
      P.union(
        "AMOUNT_MISMATCH",
        "CMS_TIMEOUT",
        "GATEWAY_TIMEOUT",
        "GATEWAY_ERROR",
        "VERIFY_WINDOW_MISSED",
        "INVALID_CREDENTIALS",
        "TEST_CREDENTIALS_IN_LIVE",
        "SEAL_KEY_UNKNOWN",
        "SEAL_INVALID",
        "REFUND_EXCEEDS_PAID",
        "REFUND_IN_PROGRESS",
        "REFUND_NOT_SUPPORTED",
        "DELIVERY_NOT_PENDING",
        "ITEMS_SUM_MISMATCH"
      ), () => null
    )
    .exhaustive();
}
