import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { refundProjectionSchema } from "@repo/schema";

import { lockOrderForUpdate, postgresTransaction, relationId, writeCmsEvent } from "@/shared/lib";

import type { PaymentRefund } from "../../generated/payload-types";

/** Who a refund event names: a staff user (`staffActor` of the request user) or the system. */
export type RefundActor =
  | { actor: { kind: "staff" }; actorId: string; actorName: string }
  | { actor: { kind: "system" }; actorId: null; actorName: string };

export const SYSTEM_REFUND_ACTOR = { actor: { kind: "system", }, actorId: null, actorName: "سامانه", } as const satisfies RefundActor;

/** The value a settled or rejected refund keeps as its destination: the bank details never outlive the refund. */
export const CLEARED_DESTINATION = { cardNumber: null, holderName: null, sheba: null, } as const;

/** Whether the customer gave the refund a destination; an empty string is no destination. */
export function hasRefundDestination(refund: Pick<PaymentRefund, "destination">): boolean {
  return Boolean(refund.destination?.sheba) || Boolean(refund.destination?.cardNumber);
}

/** Whether one of the refunds is pending without a destination, so the customer still has to submit one. */
export function awaitsRefundDestination(refunds: Pick<PaymentRefund, "destination" | "status">[]): boolean {
  return refunds.some((refund) => refund.status === "pending" && !hasRefundDestination(refund));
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
 * Locks the payment row in the caller's transaction and reads its money; null when there is no such payment.
 * The lock order everywhere is order -> attempt -> payment: a caller that writes the order locks it first.
 */
export async function lockPayment(req: PayloadRequest, paymentId: number) {
  const locked = await postgresTransaction(req).execute<{
    paid_amount: number | string;
    paid_at: Date | string | null;
    refunded_amount: number | string;
  }>(sql`
    SELECT paid_amount, paid_at, refunded_amount
    FROM payments
    WHERE id = ${paymentId}
    FOR UPDATE
  `);
  const row = locked.rows[0];

  if (!row) return null;

  return {
    paidAmount: Number(row.paid_amount),
    paidAt: row.paid_at === null ? null : new Date(row.paid_at).toISOString(),
    refundedAmount: Number(row.refunded_amount),
  };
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
    hasDestination: hasRefundDestination(refund),
    id: refund.id,
    status: refund.status,
    transferReference: refund.providerReference ?? null,
    transferredAt: refund.transferredAt ?? null,
  });
}

/** The refunds of one order, oldest first, read with the access the named caller below chose. */
async function findOrderRefunds(
  req: PayloadRequest,
  orderId: number,
  access: { overrideAccess: true } | { overrideAccess: false; user: PayloadRequest["user"] },
): Promise<PaymentRefund[]> {
  const refunds = await req.payload.find({
    collection: "payment-refunds",
    depth: 0,
    ...access,
    pagination: false,
    req,
    sort: "createdAt",
    where: { "payment.order": { equals: orderId, }, },
  });

  return refunds.docs;
}

/** The refunds of a customer's order, oldest first. Call it only after the caller checked the order's owner. */
export function customerOrderRefunds(req: PayloadRequest, orderId: number): Promise<PaymentRefund[]> {
  // Deliberate overrideAccess exception: refund reads are admin-only; the caller's ownership check guards it.
  return findOrderRefunds(req, orderId, { overrideAccess: true, });
}

/** The refunds of an order as the staff user of the request may read them (spec U-14): refund reads are admin-only. */
export function staffOrderRefunds(req: PayloadRequest, orderId: number): Promise<PaymentRefund[]> {
  return findOrderRefunds(req, orderId, { overrideAccess: false, user: req.user, });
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
        // `hasRefundDestination` in SQL: a null or empty Sheba and a null or empty card number.
        { or: [{ "destination.sheba": { exists: false, }, }, { "destination.sheba": { equals: "", }, }], },
        { or: [{ "destination.cardNumber": { exists: false, }, }, { "destination.cardNumber": { equals: "", }, }], }
      ],
    },
  });

  return new Set(refunds.docs.flatMap((refund) => (
    typeof refund.payment === "number" || !refund.payment.order
      ? []
      : [relationId(refund.payment.order)]
  )));
}

/** Whether the order has a pending refund that has no destination yet. */
export async function needsRefundDestination(req: PayloadRequest, orderId: number): Promise<boolean> {
  return (await ordersNeedingRefundDestination(req, [orderId])).has(orderId);
}

/**
 * Locks the refund row when it belongs to the order and returns its status; null when it does not.
 * A concurrent settle or reject either runs first or sees what the caller writes next.
 */
export async function lockOrderRefundStatus(
  req: PayloadRequest,
  ids: { orderId: number; refundId: number | string },
): Promise<string | null> {
  const locked = await postgresTransaction(req).execute<{ status: string }>(sql`
    SELECT payment_refunds.status
    FROM payment_refunds
    JOIN payments ON payments.id = payment_refunds.payment_id
    WHERE payment_refunds.id = ${ids.refundId}
      AND payments.order_id = ${ids.orderId}
    FOR UPDATE OF payment_refunds
  `);

  return locked.rows[0]?.status ?? null;
}

type PendingRefundErrors = { CONFLICT: () => Error; NOT_FOUND: () => Error };

/**
 * Locks order, then payment, then the refund row (the order -> attempt -> payment order every writer uses)
 * and requires the refund to still be pending.
 */
export async function lockPendingRefund(req: PayloadRequest, errors: PendingRefundErrors, refundId: number | string) {
  // Deliberate overrideAccess exception: refunds are admin-read only; the caller checked the admin first.
  const found = await req.payload.findByID({
    collection: "payment-refunds",
    depth: 1,
    disableErrors: true,
    id: refundId,
    overrideAccess: true,
    req,
  });

  // A custom-order payment has no order: this order-scoped lock does not serve it.
  if (!found || typeof found.payment === "number" || !found.payment.order) throw errors.NOT_FOUND();
  const lockedRefundId = found.id;
  const paymentId = found.payment.id;
  const orderId = relationId(found.payment.order);

  if (!await lockOrderForUpdate(req, orderId)) throw errors.NOT_FOUND();
  const payment = await lockPayment(req, paymentId);

  if (!payment) throw errors.NOT_FOUND();
  const lockedRefund = await postgresTransaction(req).execute<{ amount: number | string; status: string }>(sql`
    SELECT amount, status
    FROM payment_refunds
    WHERE id = ${lockedRefundId}
    FOR UPDATE
  `);
  const refundRow = lockedRefund.rows[0];

  if (refundRow?.status !== "pending") throw errors.CONFLICT();

  return {
    orderId,
    payment: { paidAmount: payment.paidAmount, refundedAmount: payment.refundedAmount, },
    paymentId,
    refund: { amount: Number(refundRow.amount), id: lockedRefundId, },
  };
}
