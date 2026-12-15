import type { CustomOrderPaymentPurpose } from "@repo/contracts/custom-orders";
import type { PaymentAttemptStatus, PaymentRejectionReason } from "@repo/schema/payments/payment-attempt";
import type { PayloadRequest } from "payload";

import { orderEntity } from "@repo/schema/orders/order";
import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match, P } from "ts-pattern";

import type { OrderStatus } from "@/modules/orders";

import { type LockedCustomOrder, writeCmsEvent } from "@/shared/lib";

import type { PaymentHandlers } from "./payment.types";
import type { PaymentTarget } from "./target.util";

import { customOrderAmountDue, lockAttemptByReference, type LockedTarget } from "./_attempt-lock.service";
import {
  decidePrepare,
  VERIFYING_LEASE_MS,
} from "./verification-policy.service";

type CustomOrderStatus = LockedCustomOrder["status"];

/**
 * The order lifecycle the prepare policy reads, for a custom order paying one purpose: the status that takes
 * this payment is `pending-payment`; a closed order keeps its cause; a later status already received it.
 */
function payableStatusOf(status: CustomOrderStatus, purpose: CustomOrderPaymentPurpose): OrderStatus {
  return match({ purpose, status, })
    .with({ status: "expired", }, () => "expired" as const)
    .with({ status: "cancelled", }, () => "cancelled" as const)
    .with({ purpose: "deposit", status: "awaiting-deposit", }, () => "pending-payment" as const)
    .with({ purpose: "balance", status: "awaiting-balance", }, () => "pending-payment" as const)
    .with(
      { purpose: "deposit", status: P.union("deposit-paid", "design-review", "in-production", "awaiting-balance", "ready-to-ship", "shipped", "delivered"), },
      { purpose: "balance", status: P.union("ready-to-ship", "shipped", "delivered"), },
      () => "paid" as const,
    )
    // A balance attempt opens only in `awaiting-balance` and statuses never move back: an earlier status is not payable.
    .with({ purpose: "balance", status: P.union("awaiting-deposit", "deposit-paid", "design-review", "in-production"), }, () => "cancelled" as const)
    .exhaustive();
}

/** The amount and lifecycle the prepare policy checks an attempt against, for any target. */
function payableState(req: PayloadRequest, locked: LockedTarget): Promise<{ finalAmount: number; status: OrderStatus }> {
  return match(locked)
    .with({ targetType: "order", }, ({ order, }) => Promise.resolve({
      finalAmount: order.finalAmount,
      status: orderEntity.fields.status.schema.parse(order.status),
    }))
    .with({ targetType: "custom-order", }, async ({ customOrder, purpose, }) => ({
      finalAmount: await customOrderAmountDue(req, customOrder, purpose),
      status: payableStatusOf(customOrder.status, purpose),
    }))
    .exhaustive();
}

/**
 * Records a refused attempt on its target: an order gets its timeline event and the `payment.rejected`
 * notification; a custom order gets its timeline event (its notifications come with its own lifecycle).
 */
function recordRejection(
  req: PayloadRequest,
  target: PaymentTarget,
  details: { attemptId: number; nowMs: number; paymentId: number; provider: string; reason: PaymentRejectionReason },
) {
  const metadata = { attemptId: details.attemptId, reason: details.reason, };

  return match(target)
    .with({ targetType: "order", }, async ({ orderId, }) => {
      await req.payload.create({
        collection: "order-events",
        data: {
          actorId: details.provider,
          actorName: details.provider,
          actorType: "service",
          metadata,
          order: orderId,
          type: "payment-rejected",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });

      return req.payload.create({
        collection: "outbox-events",
        data: {
          aggregate: "payment",
          aggregateId: String(details.paymentId),
          nextAttemptAt: new Date(details.nowMs).toISOString(),
          payload: { orderId, reason: details.reason, },
          status: "pending",
          type: "payment.rejected",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
    })
    .with({ targetType: "custom-order", }, ({ customOrderId, purpose, }) => req.payload.create({
      collection: "custom-order-events",
      data: {
        actor: "system",
        actorId: details.provider,
        actorName: details.provider,
        customOrder: customOrderId,
        metadata,
        type: match(purpose)
          .with("deposit", () => "deposit-rejected" as const)
          .with("balance", () => "balance-rejected" as const)
          .exhaustive(),
      },
      // Deliberate overrideAccess exception: custom-order events have no create access; only this service writes them.
      overrideAccess: true,
      req,
    }))
    .exhaustive();
}

async function otherAttemptStatuses(
  req: PayloadRequest,
  paymentId: number,
  attemptId: number,
): Promise<PaymentAttemptStatus[]> {
  const attempts = await req.payload.find({
    collection: "legacy-payment-attempts",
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
    const { attempt, attemptId, locked, paymentId, target, } = await lockAttemptByReference(req, errors, input);
    const nowMs = Date.now();
    const decision = decidePrepare({
      attempt,
      now: nowMs,
      order: await payableState(req, locked),
      otherAttemptStatuses: await otherAttemptStatuses(req, paymentId, attemptId),
    });
    const unchanged = { amount: null, outcome: null, reason: null, target, };
    const result = await match(decision)
      .with({ kind: "verify", }, async () => {
        await req.payload.update({
          collection: "legacy-payment-attempts",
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
          collection: "legacy-payment-attempts",
          data: { rejectionReason: reason, status: "rejected", },
          id: attemptId,
          overrideAccess: false,
          req,
          user: req.user,
        });
        await recordRejection(req, target, { attemptId, nowMs, paymentId, provider: input.provider, reason, });

        return { ...unchanged, decision: "reject" as const, reason, };
      })
      .exhaustive();

    if (started) await commitTransaction(req);
    if (result.decision === "reject") {
      writeCmsEvent(
        "info",
        { event: "payment.verification.rejected", paymentId, reason: result.reason, targetType: target.targetType, },
        "Payment verification rejected before the gateway call",
      );
    }

    return result;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
};
