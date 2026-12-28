import { commitTransaction, initTransaction, killTransaction } from "payload";

import {
  bookSettledRefund,
  CLEARED_DESTINATION,
  isRefundReferenceUsed,
  lockPendingRefund,
  logRefundMilestone,
  refundProjection,
} from "@/modules/refunds";
import { isAdmin, staffActor } from "@/shared/lib";

import type { PaymentHandlers } from "./payment.types";

export const rejectRefundHandler: PaymentHandlers["rejectRefund"] = async ({ errors, input, req, }) => {
  const admin = isAdmin(req.user) ? staffActor(req.user) : null;

  if (!admin) throw errors.FORBIDDEN();
  const started = await initTransaction(req);

  try {
    const { orderId, paymentId, refund } = await lockPendingRefund(req, errors, input.refundId);
    // Deliberate overrideAccess exception: refunds have no update access; the admin check above guards it.
    const rejected = await req.payload.update({
      collection: "order-refunds",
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

    if (await isRefundReferenceUsed(req, input.transferReference)) throw errors.CONFLICT();
    // Deliberate overrideAccess exception: refunds have no update access; the admin check above guards it.
    const settled = await req.payload.update({
      collection: "order-refunds",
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
    await bookSettledRefund(req, { actor: admin, orderId, payment, paymentId, refund, });

    if (started) await commitTransaction(req);
    logRefundMilestone("settled", { orderId, paymentId, refundId: refund.id, });

    return refundProjection(settled);
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
};
