import type { LockedOrder } from "../../lib/postgres-transaction";

export type SuccessfulVerificationDecision = "fulfill" | "late-confirmation";

export function classifySuccessfulVerification(
  order: Omit<Pick<LockedOrder, "paymentDeadline" | "status" | "stockReleasedAt">, "stockReleasedAt"> & {
    stockReleasedAt?: string | null
  },
  now = Date.now(),
): SuccessfulVerificationDecision {
  if (order.status !== "pending-payment" || order.stockReleasedAt != null) {
    return "late-confirmation";
  }
  if (order.paymentDeadline === null || Date.parse(order.paymentDeadline) <= now) {
    return "late-confirmation";
  }

  return "fulfill";
}
