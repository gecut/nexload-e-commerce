import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { refundProjectionSchema } from "@repo/schema";

import type { PaymentRefund } from "../../generated/payload-types";

import { writeCmsEvent } from "../../lib/logging";
import { postgresTransaction } from "../../lib/postgres-transaction";

export type RefundCause = "order-cancelled" | "return" | "verification-incident" | "other";

/** What is still refundable: the captured money minus what was refunded and what pending refunds already claim. */
export function refundableAmount(
  payment: { paidAmount: number; refundedAmount: number },
  pendingAmounts: number[],
): number {
  const pending = pendingAmounts.reduce((total, amount) => total + amount, 0);

  return Math.max(0, payment.paidAmount - payment.refundedAmount - pending);
}

export function paymentStatusAfterRefund(
  paidAmount: number,
  refundedAmount: number,
): "paid" | "partially-refunded" | "refunded" {
  if (refundedAmount <= 0) return "paid";
  if (refundedAmount < paidAmount) return "partially-refunded";

  return "refunded";
}

/**
 * Locks the payment row in the caller's transaction and returns what is still refundable.
 * Pending refunds are read after the lock, so a refund another transaction opened is counted.
 */
export async function remainingRefundable(req: PayloadRequest, paymentId: number): Promise<number> {
  const transaction = postgresTransaction(req);
  const locked = await transaction.execute<{ paid_amount: number | string; refunded_amount: number | string }>(sql`
    SELECT paid_amount, refunded_amount
    FROM payments
    WHERE id = ${paymentId}
    FOR UPDATE
  `);
  const payment = locked.rows[0];

  if (!payment) throw new Error("PAYMENT_NOT_FOUND");
  const pending = await transaction.execute<{ amount: number | string }>(sql`
    SELECT amount
    FROM payment_refunds
    WHERE payment_id = ${paymentId} AND status = 'pending'
  `);

  return refundableAmount(
    { paidAmount: Number(payment.paid_amount), refundedAmount: Number(payment.refunded_amount), },
    pending.rows.map((row) => Number(row.amount)),
  );
}

/** Runs in the caller's transaction. Locks the payment row. Throws Error("REFUND_EXCEEDS_PAID") or Error("REFUND_AMOUNT_INVALID"). */
export async function openRefund(
  req: PayloadRequest,
  input: {
    amount: number;
    cause: RefundCause;
    orderId: number;
    paymentId: number;
    reasonText: string;
    requestedBy: number | null;
  },
): Promise<{ refundId: number }> {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) throw new Error("REFUND_AMOUNT_INVALID");
  if (input.amount > await remainingRefundable(req, input.paymentId)) throw new Error("REFUND_EXCEEDS_PAID");

  // Deliberate overrideAccess exception: refunds have no create access; callers check their actor first.
  const refund = await req.payload.create({
    collection: "payment-refunds",
    data: {
      amount: input.amount,
      cause: input.cause,
      payment: input.paymentId,
      reason: input.reasonText,
      requestedBy: input.requestedBy,
      status: "pending",
    },
    overrideAccess: true,
    req,
  });
  await req.payload.create({
    collection: "order-events",
    data: {
      actorId: input.requestedBy === null ? null : String(input.requestedBy),
      actorName: input.requestedBy === null ? "سامانه" : "مدیر",
      actorType: input.requestedBy === null ? "system" : "staff",
      metadata: { cause: input.cause, refundId: refund.id, stage: "opened", },
      order: input.orderId,
      type: "refunded",
    },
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
    overrideAccess: true,
    req,
  });

  return { refundId: refund.id };
}

type RefundMilestone = "opened" | "rejected" | "settled";

const MILESTONE_MESSAGES = {
  opened: "Refund opened",
  rejected: "Refund rejected",
  settled: "Refund settled",
} as const satisfies Record<RefundMilestone, string>;

/** Logs a refund milestone; call it after the transaction that wrote the refund commits. */
export function logRefundMilestone(
  stage: RefundMilestone,
  ids: { orderId: number; paymentId: number; refundId: number },
): void {
  writeCmsEvent("success", { event: `payment.refund.${stage}`, ...ids, }, MILESTONE_MESSAGES[stage]);
}

/** The refund as the customer and the admin API see it; the destination itself never leaves the CMS. */
export function refundProjection(refund: PaymentRefund) {
  return refundProjectionSchema.parse({
    amount: refund.amount,
    cause: refund.cause,
    hasDestination: Boolean(refund.destination?.sheba ?? refund.destination?.cardNumber),
    id: refund.id,
    status: refund.status,
    transferReference: refund.providerReference ?? null,
    transferredAt: refund.transferredAt ?? null,
  });
}

/** The refunds of one order, oldest first; call it only after the caller checked the order's owner. */
export async function orderRefunds(req: PayloadRequest, orderId: number): Promise<PaymentRefund[]> {
  const refunds = await req.payload.find({
    collection: "payment-refunds",
    depth: 0,
    // Deliberate overrideAccess exception: refund reads are admin-only; the caller's ownership check guards it.
    overrideAccess: true,
    pagination: false,
    req,
    sort: "createdAt",
    where: { "payment.order": { equals: orderId, }, },
  });

  return refunds.docs;
}

/** The orders among `orderIds` with a pending refund that has no destination yet, in one query. */
export async function ordersNeedingRefundDestination(req: PayloadRequest, orderIds: number[]): Promise<Set<number>> {
  if (orderIds.length === 0) return new Set();
  const refunds = await req.payload.find({
    collection: "payment-refunds",
    depth: 1,
    // Deliberate overrideAccess exception: refund reads are admin-only; the caller's ownership check guards it.
    overrideAccess: true,
    pagination: false,
    req,
    select: { payment: true, },
    where: {
      and: [
        { "payment.order": { in: orderIds, }, },
        { status: { equals: "pending", }, },
        { "destination.sheba": { exists: false, }, },
        { "destination.cardNumber": { exists: false, }, }
      ],
    },
  });

  return new Set(refunds.docs.flatMap((refund) => (
    typeof refund.payment === "number"
      ? []
      : [typeof refund.payment.order === "number" ? refund.payment.order : refund.payment.order.id]
  )));
}

/** Whether the order has a pending refund that has no destination yet. */
export async function needsRefundDestination(req: PayloadRequest, orderId: number): Promise<boolean> {
  return (await ordersNeedingRefundDestination(req, [orderId])).has(orderId);
}
