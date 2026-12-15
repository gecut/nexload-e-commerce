import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";

import { postgresTransaction } from "@/shared/lib";

import { lockPayment, type RefundActor, SYSTEM_REFUND_ACTOR } from "./refund.service";

export type RefundCause = "order-cancelled" | "return" | "verification-incident" | "other";

/** What is still refundable: the captured money minus what was refunded and what pending refunds already claim. */
export function refundableAmount(
  payment: { paidAmount: number; refundedAmount: number },
  pendingAmounts: number[],
): number {
  const pending = pendingAmounts.reduce((total, amount) => total + amount, 0);

  return Math.max(0, payment.paidAmount - payment.refundedAmount - pending);
}

/**
 * Locks the payment row in the caller's transaction and returns what is still refundable.
 * Pending refunds are read after the lock, so a refund another transaction opened is counted.
 */
export async function remainingRefundable(req: PayloadRequest, paymentId: number): Promise<number> {
  const payment = await lockPayment(req, paymentId);

  if (!payment) throw new Error("PAYMENT_NOT_FOUND");
  const pending = await postgresTransaction(req).execute<{ amount: number | string }>(sql`
    SELECT amount
    FROM order_refunds
    WHERE payment_id = ${paymentId} AND status = 'pending'
  `);

  return refundableAmount(payment, pending.rows.map((row) => Number(row.amount)));
}

/** Runs in the caller's transaction. Locks the payment row. Throws Error("REFUND_EXCEEDS_PAID") or Error("REFUND_AMOUNT_INVALID"). */
export async function openRefund(
  req: PayloadRequest,
  input: {
    actor: RefundActor;
    amount: number;
    cause: RefundCause;
    orderId: number;
    paymentId: number;
    reasonText: string;
  },
): Promise<{ refundId: number }> {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) throw new Error("REFUND_AMOUNT_INVALID");
  if (input.amount > await remainingRefundable(req, input.paymentId)) throw new Error("REFUND_EXCEEDS_PAID");

  // Deliberate overrideAccess exception: refunds have no create access; callers check their actor first.
  const refund = await req.payload.create({
    collection: "order-refunds",
    data: {
      amount: input.amount,
      cause: input.cause,
      payment: input.paymentId,
      reason: input.reasonText,
      requestedBy: input.actor.actorId === null ? null : Number(input.actor.actorId),
      status: "pending",
    },
    overrideAccess: true,
    req,
  });
  await req.payload.create({
    collection: "order-events",
    data: {
      actorId: input.actor.actorId,
      actorName: input.actor.actorName,
      actorType: input.actor.actor.kind,
      metadata: { cause: input.cause, refundId: refund.id, stage: "opened", },
      order: input.orderId,
      type: "refunded",
    },
    // Deliberate overrideAccess exception: callers authorized the actor; a system-opened refund may run with no request user.
    overrideAccess: true,
    req,
  });
  await req.payload.create({
    collection: "outbox-events",
    data: {
      aggregate: "refund",
      aggregateId: String(refund.id),
      nextAttemptAt: new Date().toISOString(),
      payload: { amount: input.amount, orderId: input.orderId, paymentId: input.paymentId, refundId: refund.id, },
      status: "pending",
      type: "refund.opened",
    },
    // Deliberate overrideAccess exception: callers authorized the actor; the request user may be none, or staff without outbox access.
    overrideAccess: true,
    req,
  });

  return { refundId: refund.id };
}

/** Why an incident refund exists: the customer's money was captured for an order that could not take it. */
export const INCIDENT_REFUND_REASON = "پرداخت برای سفارشی ثبت شد که قابل پرداخت نبود.";

/**
 * Opens the system refund of a capture the order could not take (paid late, paid twice, wrong amount). Runs in the
 * caller's transaction after the caller added the capture to `paidAmount`; locks the payment row.
 */
export function openIncidentRefund(
  req: PayloadRequest,
  input: { amount: number; orderId: number; paymentId: number },
): Promise<{ refundId: number }> {
  return openRefund(req, {
    ...input,
    actor: SYSTEM_REFUND_ACTOR,
    cause: "verification-incident",
    reasonText: INCIDENT_REFUND_REASON,
  });
}
