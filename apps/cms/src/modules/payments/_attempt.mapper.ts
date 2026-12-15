import type { LegacyPaymentAttempt } from "../../generated/payload-types";

export function toPaymentAttemptProjection(attempt: LegacyPaymentAttempt) {
  return {
    amount: attempt.amount,
    attemptId: attempt.id,
    gatewayToken: attempt.authority ?? null,
  };
}
