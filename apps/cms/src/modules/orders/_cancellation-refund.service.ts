import type { PayloadRequest } from "payload";

import { match, P } from "ts-pattern";

import { openRefund, type RefundActor, remainingRefundable, SYSTEM_REFUND_ACTOR } from "@/modules/refunds";

import type { TransitionRequest } from "./transition.service";

/** A staff transition carries its `staffActor`; a customer or system cancel opens the refund as the system. */
function refundActor(request: TransitionRequest): RefundActor {
  return match(request)
    .with({ actor: { kind: "staff", }, actorId: P.string, }, ({ actorId, actorName }) => ({
      actor: { kind: "staff", } as const,
      actorId,
      actorName,
    }))
    // `runStaffTransition` always sets the staff actorId; a staff request without one names no staff user.
    .with({ actor: { kind: "staff", }, actorId: P.nullish, }, () => SYSTEM_REFUND_ACTOR)
    .with({ actor: { kind: P.union("customer", "system"), }, }, () => SYSTEM_REFUND_ACTOR)
    .exhaustive();
}

export type OpenedRefund = { paymentId: number; refundId: number };

/**
 * Opens a refund of what the order's payment still has refundable. The order is locked by the caller;
 * `remainingRefundable` locks the payment. An order with no payment, or nothing left to refund, opens none.
 */
export async function openCancellationRefund(req: PayloadRequest, request: TransitionRequest): Promise<OpenedRefund | null> {
  const payments = await req.payload.find({
    collection: "payments",
    depth: 0,
    // `(order, purpose)` is unique and an order payment is always `full`: an order has at most one payment.
    limit: 1,
    // The lifecycle decision authorized the cancel; the payment read must see the order's payment for any actor.
    overrideAccess: true,
    req,
    where: { order: { equals: request.orderId, }, },
  });
  const payment = payments.docs[0];

  if (!payment) return null;
  const amount = await remainingRefundable(req, payment.id);

  if (amount <= 0) return null;
  const { refundId } = await openRefund(req, {
    actor: refundActor(request),
    amount,
    cause: "order-cancelled",
    orderId: request.orderId,
    paymentId: payment.id,
    reasonText: request.reason ?? "لغو سفارش",
  });

  return { paymentId: payment.id, refundId, };
}
