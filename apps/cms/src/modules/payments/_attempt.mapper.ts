import type { PaymentAttempt } from "../../generated/payload-types";

export function toPaymentAttemptProjection(attempt: PaymentAttempt) {
  return {
    amount: attempt.amount,
    attemptId: attempt.id,
    gatewayToken: attempt.authority ?? null,
  };
}
