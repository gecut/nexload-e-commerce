import type { PayloadRequest } from "payload";

import { isUniqueViolation } from "@/shared/lib";

import type { OrderRefund } from "../../generated/payload-types";

import { refundableAmount, type RefundCause, remainingRefundable } from "./opening.service";
import { lockPayment, paymentStatusAfterRefund, type RefundActor } from "./refund.service";

type StaffRefundActor = Extract<RefundActor, { actor: { kind: "staff" } }>;

/** Whether another refund already carries this tracking number: one transfer pays one refund. */
export async function isRefundReferenceUsed(req: PayloadRequest, reference: string): Promise<boolean> {
  // Deliberate overrideAccess exception: refunds are admin-read only; the callers check the admin first.
  const used = await req.payload.count({
    collection: "order-refunds",
    overrideAccess: true,
    req,
    where: { providerReference: { equals: reference, }, },
  });

  return used.totalDocs > 0;
}

/**
 * What follows from a refund whose money has reached the customer: the sum and status of the payment, the event of the
 * order and the message to the customer. The caller locked the payment, checked the admin and wrote the refund as paid.
 */
export async function bookSettledRefund(
  req: PayloadRequest,
  input: {
    actor: StaffRefundActor;
    orderId: number;
    payment: { paidAmount: number; refundedAmount: number };
    paymentId: number;
    refund: Pick<OrderRefund, "amount" | "id">;
  },
): Promise<void> {
  const { actor, orderId, payment, paymentId, refund } = input;
  const refundedAmount = payment.refundedAmount + refund.amount;

  await req.payload.update({
    collection: "payments",
    data: { refundedAmount, status: paymentStatusAfterRefund(payment.paidAmount, refundedAmount), },
    id: paymentId,
    overrideAccess: false,
    req,
    user: req.user,
  });
  await req.payload.create({
    collection: "order-events",
    data: {
      actorId: actor.actorId,
      actorName: actor.actorName,
      actorType: "staff",
      metadata: { refundId: refund.id, stage: "settled", },
      order: orderId,
      type: "refunded",
    },
    overrideAccess: false,
    req,
    user: req.user,
  });
  await req.payload.create({
    collection: "outbox-events",
    data: {
      aggregate: "refund",
      aggregateId: String(refund.id),
      nextAttemptAt: new Date().toISOString(),
      payload: { amount: refund.amount, orderId, paymentId, refundId: refund.id, },
      status: "pending",
      type: "refund.settled",
    },
    overrideAccess: false,
    req,
    user: req.user,
  });
}

/** The one payment of an order as the admin of the request reads it, or null: `(order, purpose)` is unique and an order payment is always `full`. */
async function orderPayment(req: PayloadRequest, orderId: number) {
  const payments = await req.payload.find({
    collection: "payments",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    select: { paidAmount: true, refundedAmount: true, },
    user: req.user,
    where: { order: { equals: orderId, }, },
  });

  return payments.docs[0] ?? null;
}

/** What a refund of the order may still take, read without a lock: only to show it. 0 for an order without a payment. */
export async function orderRefundableAmount(req: PayloadRequest, orderId: number): Promise<number> {
  const payment = await orderPayment(req, orderId);

  if (!payment) return 0;
  const pending = await req.payload.find({
    collection: "order-refunds",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    select: { amount: true, },
    user: req.user,
    where: { payment: { equals: payment.id, }, status: { equals: "pending", }, },
  });

  return refundableAmount(payment, pending.docs.map(({ amount }) => amount));
}

export type TransferredRefundRefusal = "exceeds-refundable" | "reference-used";

/**
 * Records a refund that an admin already transferred. It is written as paid at once, so nobody is asked for a bank
 * account and nobody pays it a second time. Runs in the caller's transaction after the order is locked (the lock order
 * is order -> payment -> refund) and after the admin check. A refusal writes nothing that the caller may keep: it has
 * to roll back.
 */
export async function recordTransferredRefund(
  req: PayloadRequest,
  input: {
    actor: StaffRefundActor;
    amount: number;
    cause: RefundCause;
    orderId: number;
    reasonText: string;
    reference: string;
    transferredAt: string;
  },
): Promise<{ paymentId: number; refundId: number } | { refused: TransferredRefundRefusal }> {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) throw new Error("REFUND_AMOUNT_INVALID");
  const paymentId = (await orderPayment(req, input.orderId))?.id;

  if (paymentId === undefined) return { refused: "exceeds-refundable", };
  const payment = await lockPayment(req, paymentId);

  if (!payment || input.amount > await remainingRefundable(req, paymentId)) return { refused: "exceeds-refundable", };
  if (await isRefundReferenceUsed(req, input.reference)) return { refused: "reference-used", };

  try {
    // Deliberate overrideAccess exception: refunds have no create access; the caller checked the admin.
    const refund = await req.payload.create({
      collection: "order-refunds",
      data: {
        amount: input.amount,
        cause: input.cause,
        payment: paymentId,
        providerReference: input.reference,
        reason: input.reasonText,
        requestedBy: Number(input.actor.actorId),
        status: "paid",
        transferredAt: input.transferredAt,
      },
      overrideAccess: true,
      req,
    });

    await bookSettledRefund(req, { actor: input.actor, orderId: input.orderId, payment, paymentId, refund, });

    return { paymentId, refundId: refund.id, };
  } catch (error) {
    // The same number on another order at the same moment: that order is not locked here, but the index is unique.
    if (isUniqueViolation(error, { collection: "order-refunds", path: "providerReference", })) return { refused: "reference-used", };
    throw error;
  }
}
