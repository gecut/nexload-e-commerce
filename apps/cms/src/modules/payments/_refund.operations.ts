import { commitTransaction, initTransaction, killTransaction } from "payload";

import { staffActor } from "@/modules/orders";
import {
  CLEARED_DESTINATION,
  lockPendingRefund,
  logRefundMilestone,
  paymentStatusAfterRefund,
  refundProjection,
} from "@/modules/refunds";
import { isAdmin } from "@/shared/lib";

import type { PaymentHandlers } from "./payment.types";

export const rejectRefundHandler: PaymentHandlers["rejectRefund"] = async ({ errors, input, req, }) => {
  const admin = isAdmin(req.user) ? staffActor(req.user) : null;

  if (!admin) throw errors.FORBIDDEN();
  const started = await initTransaction(req);

  try {
    const { orderId, paymentId, refund } = await lockPendingRefund(req, errors, input.refundId);
    // Deliberate overrideAccess exception: refunds have no update access; the admin check above guards it.
    const rejected = await req.payload.update({
      collection: "payment-refunds",
      data: {
        destination: CLEARED_DESTINATION,
        rejectionNote: input.note,
        status: "rejected",
      },
      id: refund.id,
      overrideAccess: true,
      req,
    });
    await req.payload.create({
      collection: "order-events",
      data: {
        actorId: admin.actorId,
        actorName: admin.actorName,
        actorType: "staff",
        metadata: { refundId: refund.id, stage: "rejected", },
        order: orderId,
        type: "refunded",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });

    if (started) await commitTransaction(req);
    logRefundMilestone("rejected", { orderId, paymentId, refundId: refund.id, });

    return refundProjection(rejected);
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
};

export const settleRefundHandler: PaymentHandlers["settleRefund"] = async ({ errors, input, req, }) => {
  const admin = isAdmin(req.user) ? staffActor(req.user) : null;

  if (!admin) throw errors.FORBIDDEN();
  const started = await initTransaction(req);

  try {
    const { orderId, payment, paymentId, refund } = await lockPendingRefund(req, errors, input.refundId);
    // Deliberate overrideAccess exception: refunds are admin-read only; the admin check above guards it.
    const duplicate = await req.payload.count({
      collection: "payment-refunds",
      overrideAccess: true,
      req,
      where: { providerReference: { equals: input.transferReference, }, },
    });

    if (duplicate.totalDocs > 0) throw errors.CONFLICT();
    // Deliberate overrideAccess exception: refunds have no update access; the admin check above guards it.
    const settled = await req.payload.update({
      collection: "payment-refunds",
      data: {
        destination: CLEARED_DESTINATION,
        providerReference: input.transferReference,
        status: "paid",
        transferredAt: input.transferredAt,
      },
      id: refund.id,
      overrideAccess: true,
      req,
    });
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
        actorId: admin.actorId,
        actorName: admin.actorName,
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

    if (started) await commitTransaction(req);
    logRefundMilestone("settled", { orderId, paymentId, refundId: refund.id, });

    return refundProjection(settled);
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
};
