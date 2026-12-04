import type { paymentAttemptStatuses, PaymentRejectionReason } from "@repo/schema/payments/payment-attempt";

import { match, P } from "ts-pattern";

import type { OrderStatus } from "../orders/order-lifecycle";

export type AttemptStatus = (typeof paymentAttemptStatuses)[number];

export type PrepareDecision =
  | { kind: "verify" }
  | { kind: "in-progress" }
  | {
      kind: "already-recorded";
      outcome: "succeeded" | "failed" | "rejected";
      rejectionReason: PaymentRejectionReason | null;
    }
  | { kind: "reject"; reason: PaymentRejectionReason };

/** How long one verification call owns an attempt before another call may take it over. */
export const VERIFYING_LEASE_MS = 120_000;

export type PrepareInput = {
  attempt: {
    amount: number;
    expiresAt: string;
    rejectionReason: PaymentRejectionReason | null;
    status: AttemptStatus;
    verifyingUntil: string | null;
  };
  now: number;
  order: { finalAmount: number; status: OrderStatus };
  otherAttemptStatuses: AttemptStatus[];
};

const verify: PrepareDecision = { kind: "verify" };

function reject(reason: PaymentRejectionReason): PrepareDecision {
  return { kind: "reject", reason };
}

function decideRedirected({ attempt, now, order, otherAttemptStatuses }: PrepareInput): PrepareDecision {
  return match(order.status)
    .with("expired", () => reject("order-expired"))
    .with("cancelled", () => reject("order-cancelled"))
    .with("paid", "processing", "shipped", "delivered", () => reject("order-already-paid"))
    .with("pending-payment", (): PrepareDecision => {
      if (otherAttemptStatuses.some((status) => status === "verifying" || status === "verified")) {
        return reject("order-already-paid");
      }
      if (attempt.amount !== order.finalAmount) {
        return reject("amount-mismatch");
      }
      if (Date.parse(attempt.expiresAt) <= now) {
        return reject("session-expired");
      }

      return verify;
    })
    .exhaustive();
}

/** The lifecycle cancels open attempts when an order closes, so the order status names the cause. */
function cancelledAttemptRejection(orderStatus: OrderStatus): PrepareDecision {
  return match(orderStatus)
    .with("expired", () => reject("order-expired"))
    .with(
      P.union("pending-payment", "paid", "processing", "shipped", "delivered", "cancelled"),
      () => reject("order-cancelled"),
    )
    .exhaustive();
}

/** Decides, before any gateway call, what a callback for an attempt may do. First matching rule wins. */
export function decidePrepare(input: PrepareInput): PrepareDecision {
  const { attempt, now } = input;

  return match(attempt.status)
    .with("verified", (): PrepareDecision => ({ kind: "already-recorded", outcome: "succeeded", rejectionReason: null }))
    .with("failed", (): PrepareDecision => ({ kind: "already-recorded", outcome: "failed", rejectionReason: null }))
    .with("rejected", (): PrepareDecision => ({
      kind: "already-recorded",
      outcome: "rejected",
      rejectionReason: attempt.rejectionReason,
    }))
    .with("verifying", (): PrepareDecision => (
      match(attempt.verifyingUntil)
        .with(P.string, (until) => (Date.parse(until) > now ? { kind: "in-progress" as const } : verify))
        .with(null, () => verify)
        .exhaustive()
    ))
    .with("cancelled", () => cancelledAttemptRejection(input.order.status))
    .with("expired", "created", () => reject("session-expired"))
    .with("redirected", () => decideRedirected(input))
    .exhaustive();
}
