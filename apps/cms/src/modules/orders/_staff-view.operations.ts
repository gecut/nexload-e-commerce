import type { cmsOperations } from "@repo/contracts/cms";

import { orderEventEntity } from "@repo/schema/orders/order-event";
import { type PayloadRequest } from "payload";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { awaitsRefundDestination, refundProjection, staffOrderRefunds } from "@/modules/refunds";
import { ordersTakingReturns } from "@/modules/returns";
import { readCommercePolicy } from "@/modules/settings";
import { isAdmin } from "@/shared/lib";

import type { OrderRefund } from "../../generated/payload-types";

import { staffActions } from "./lifecycle.service";
import { orderTrackingUrl, toOrderSummary } from "./order.mapper";
import { staffReceiver } from "./receiver.mapper";
import { hasVerifyingAttempt, orderSummaryContext } from "./summary-context.service";

type OrderHandlers = CMSOperationHandlers<typeof cmsOperations>["orders"];

/** A refund as staff see it; the destination is given only for a pending refund, the one still to be paid. */
function staffRefund(refund: OrderRefund) {
  const destination = refund.destination;

  return {
    ...refundProjection(refund),
    destination: refund.status === "pending"
      ? {
        cardNumber: destination?.cardNumber ?? null,
        holderName: destination?.holderName ?? null,
        sheba: destination?.sheba ?? null,
      }
      : null,
  };
}

/** The event history of an order, oldest first, read with the staff member's own access. */
async function staffEvents(req: PayloadRequest, orderId: number) {
  const events = await req.payload.find({
    collection: "order-events",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    // The id breaks ties: the events of one transaction may share a timestamp.
    sort: ["createdAt", "id"],
    where: { order: { equals: orderId, }, },
  });

  const fields = orderEventEntity.fields;

  // Every writer sets the type and the actor type; a row without them fails the parse as a data integrity error.
  return events.docs.map((event) => ({
    actorName: event.actorName,
    actorType: fields.actorType.schema.parse(event.actorType),
    createdAt: event.createdAt,
    metadata: fields.metadata.schema.parse(event.metadata ?? {}),
    type: fields.type.schema.parse(event.type),
  }));
}

export const getStaffViewHandler: OrderHandlers["getStaffView"] = async ({ errors, input, req, }) => {
  const order = await req.payload.findByID({
    collection: "orders",
    depth: 0,
    disableErrors: true,
    id: input.orderId,
    overrideAccess: false,
    req,
  });

  if (!order) throw errors.NOT_FOUND();
  const policy = await readCommercePolicy(req);
  const verifying = await hasVerifyingAttempt(req, order.id);
  const admin = isAdmin(req.user);
  // Refund reads are admin-only (spec U-14): an employee's view reads none.
  const refunds = admin ? await staffOrderRefunds(req, order.id) : [];
  const status = order.status ?? "pending-payment";
  const { actions, trackingRequired, } = staffActions({
    hasVerifyingAttempt: verifying,
    role: admin ? "admin" : "employee",
    shippingProvider: order.shippingMethodSnapshot.provider ?? null,
    status,
  });

  return {
    actions,
    events: await staffEvents(req, order.id),
    order: {
      ...toOrderSummary(order, orderSummaryContext(policy, {
        needsRefundDestination: awaitsRefundDestination(refunds),
        takesReturns: (await ordersTakingReturns(req, policy.returns, [order])).has(order.id),
        verifying,
      })),
      trackingCode: order.trackingCode ?? null,
      trackingUrl: orderTrackingUrl(order),
    },
    receiver: staffReceiver(order.shippingAddressSnapshot),
    refunds: refunds.map(staffRefund),
    trackingRequired,
  };
};
