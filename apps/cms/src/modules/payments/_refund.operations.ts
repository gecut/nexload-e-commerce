
import {
  bookSettledRefund,
  CLEARED_DESTINATION,
  isRefundReferenceUsed,
  lockPendingRefund,
  logRefundMilestone,
  refundProjection,
} from "@/modules/refunds";
import { isAdmin, staffActor } from "@/shared/lib";
import { withTransaction } from "@nexload-sdk/payload-hooks";

import type { PaymentHandlers } from "./payment.types";

export const rejectRefundHandler: PaymentHandlers["rejectRefund"] = async ({ errors, input, req, }) => {
  const admin = isAdmin(req.user) ? staffActor(req.user) : null;

  if (!admin) throw errors.FORBIDDEN();
  const { ids, row } = await withTransaction(req, async () => {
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

    return { ids: { orderId, paymentId, refundId: refund.id, }, row: rejected };
  });

  logRefundMilestone("rejected", ids);

  return refundProjection(row);
};

export const settleRefundHandler: PaymentHandlers["settleRefund"] = async ({ errors, input, req, }) => {
  const admin = isAdmin(req.user) ? staffActor(req.user) : null;

  if (!admin) throw errors.FORBIDDEN();
  const { ids, row } = await withTransaction(req, async () => {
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

    return { ids: { orderId, paymentId, refundId: refund.id, }, row: settled };
  });

  logRefundMilestone("settled", ids);

  return refundProjection(row);
};
