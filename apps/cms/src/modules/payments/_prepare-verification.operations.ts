import type { PaymentAttemptStatus } from "@repo/schema/payments/payment-attempt";
import type { PayloadRequest } from "payload";

import { orderEntity } from "@repo/schema/orders/order";
import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";

import { writeCmsEvent } from "@/shared/lib";

import type { PaymentHandlers } from "./payment.types";

import { lockAttemptByReference } from "./_attempt-lock.service";
import {
  decidePrepare,
  VERIFYING_LEASE_MS,
} from "./verification-policy.service";

async function otherAttemptStatuses(
  req: PayloadRequest,
  paymentId: number,
  attemptId: number,
): Promise<PaymentAttemptStatus[]> {
  const attempts = await req.payload.find({
    collection: "payment-attempts",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    where: {
      and: [
        { payment: { equals: paymentId, }, },
        { id: { not_equals: attemptId, }, }
      ],
    },
  });

  return attempts.docs.flatMap((attempt) => (attempt.status ? [attempt.status] : []));
}

export const prepareVerificationHandler: PaymentHandlers["prepareVerification"] = async ({ errors, input, req, }) => {
  const started = await initTransaction(req);

  try {
    const { attempt, attemptId, order, orderId, paymentId, } = await lockAttemptByReference(req, errors, input);
    const nowMs = Date.now();
    const decision = decidePrepare({
      attempt,
      now: nowMs,
      order: { finalAmount: order.finalAmount, status: orderEntity.fields.status.schema.parse(order.status), },
      otherAttemptStatuses: await otherAttemptStatuses(req, paymentId, attemptId),
    });
    const unchanged = { amount: null, orderId, outcome: null, reason: null, };
    const result = await match(decision)
      .with({ kind: "verify", }, async () => {
        await req.payload.update({
          collection: "payment-attempts",
          data: { status: "verifying", verifyingUntil: new Date(nowMs + VERIFYING_LEASE_MS).toISOString(), },
          id: attemptId,
          overrideAccess: false,
          req,
          user: req.user,
        });

        return { ...unchanged, amount: attempt.amount, decision: "verify" as const, };
      })
      .with({ kind: "in-progress", }, () => ({ ...unchanged, decision: "in-progress" as const, }))
      .with({ kind: "already-recorded", }, ({ outcome, rejectionReason, }) => ({
        ...unchanged,
        decision: "already-recorded" as const,
        outcome,
        reason: rejectionReason,
      }))
      .with({ kind: "reject", }, async ({ reason, }) => {
        await req.payload.update({
          collection: "payment-attempts",
          data: { rejectionReason: reason, status: "rejected", },
          id: attemptId,
          overrideAccess: false,
          req,
          user: req.user,
        });
        await req.payload.create({
          collection: "order-events",
          data: {
            actorId: input.provider,
            actorName: input.provider,
            actorType: "service",
            metadata: { attemptId, reason, },
            order: orderId,
            type: "payment-rejected",
          },
          overrideAccess: false,
          req,
          user: req.user,
        });
        await req.payload.create({
          collection: "outbox-events",
          data: {
            aggregate: "payment",
            aggregateId: String(paymentId),
            nextAttemptAt: new Date(nowMs).toISOString(),
            payload: { orderId, reason, },
            status: "pending",
            type: "payment.rejected",
          },
          overrideAccess: false,
          req,
          user: req.user,
        });

        return { ...unchanged, decision: "reject" as const, reason, };
      })
      .exhaustive();

    if (started) await commitTransaction(req);
    if (result.decision === "reject") {
      writeCmsEvent(
        "info",
        { event: "payment.verification.rejected", orderId, reason: result.reason, },
        "Payment verification rejected before the gateway call",
      );
    }

    return result;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
};
