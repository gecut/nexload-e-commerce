import type { PayloadRequest } from "payload";

import { orderEntity } from "@repo/schema/orders/order";
import { match, P } from "ts-pattern";

import { releaseOrderStock } from "@/modules/catalog";
import { logRefundMilestone } from "@/modules/refunds";
import { cancelOpenInvoices, invoiceRefOf, isStaff, lockOrderForUpdate, writeCmsEvent } from "@/shared/lib";

import type { Order } from "../../generated/payload-types";

import { openCancellationRefund, type OpenedRefund } from "./_cancellation-refund.service";
import {
  type ClosingTarget,
  decideTransition,
  isClosingTarget,
  type LifecycleActor,
  type OrderStatus,
  type TransitionRefusal,
  type TransitionTarget,
} from "./lifecycle.service";
import { hasVerifyingAttempt } from "./summary-context.service";

export type TransitionRequest = {
  orderId: number;
  to: TransitionTarget;
  actor: LifecycleActor;
  actorId: string | null;
  actorName: string;
  reason?: string;
  trackingCode?: string;
};

type StaffUser = { firstName?: string | null; id: number | string; lastName?: string | null; role: "admin" | "employee" };

/** An active staff user: `isStaff` checks the collection, the role and the status. */
function isStaffUser(user: unknown): user is StaffUser {
  return isStaff(user);
}

/** The lifecycle actor of an active staff user; null for anyone else. */
export function staffActor(user: unknown): { actor: LifecycleActor; actorId: string; actorName: string } | null {
  if (!isStaffUser(user)) return null;

  return {
    actor: { kind: "staff", role: user.role, },
    actorId: String(user.id),
    actorName: [user.firstName, user.lastName].filter(Boolean).join(" ") || "کارمند",
  };
}

function releaseReason(to: ClosingTarget): "order-cancelled" | "order-expired" {
  return match(to)
    .with("cancelled", () => "order-cancelled" as const)
    .with("expired", () => "order-expired" as const)
    .exhaustive();
}

function writesOutboxEvent(to: TransitionTarget): boolean {
  return match(to)
    .with(P.union("processing", "shipped", "delivered", "cancelled", "expired"), () => true)
    .with("paid", () => false)
    .exhaustive();
}

/** Closes what could still take a payment: the order's open SDK invoice, and the legacy attempts not yet verifying. */
async function closeOpenAttempts(req: PayloadRequest, orderId: number): Promise<void> {
  await cancelOpenInvoices(req, [invoiceRefOf({ orderId, purpose: "full", targetType: "order", })]);
  const payments = await req.payload.find({
    collection: "payments",
    depth: 0,
    limit: 0,
    overrideAccess: true,
    pagination: false,
    req,
    where: { order: { equals: orderId, }, },
  });

  if (payments.docs.length === 0) return;
  await req.payload.update({
    collection: "legacy-payment-attempts",
    data: { status: "cancelled", },
    overrideAccess: true,
    req,
    where: {
      and: [
        { payment: { in: payments.docs.map((payment) => payment.id), }, },
        { status: { in: ["created", "redirected"], }, }
      ],
    },
  });
}

/** The order fields a transition writes besides the status: the cancel reason and the shipment times and code. */
function transitionData(request: TransitionRequest, now: string): Partial<Order> {
  return match(request.to)
    .with("cancelled", (status) => ({ cancellationReason: request.reason ?? null, cancelledAt: now, status, }))
    .with("shipped", (status) => ({
      shippedAt: now,
      status,
      ...(request.trackingCode === undefined ? {} : { trackingCode: request.trackingCode, }),
    }))
    .with("delivered", (status) => ({ deliveredAt: now, status, }))
    .with(P.union("paid", "processing", "expired"), (status) => ({ status, }))
    .exhaustive();
}

/** The milestone logs of a transition. Call it after the caller's transaction commits. */
export function logOrderTransitioned(
  request: TransitionRequest,
  from: OrderStatus,
  openedRefund: OpenedRefund | null = null,
): void {
  if (openedRefund) logRefundMilestone("opened", { orderId: request.orderId, ...openedRefund, });
  writeCmsEvent(
    "success",
    {
      actorKind: request.actor.kind,
      event: "order.lifecycle.transitioned",
      from,
      orderId: request.orderId,
      to: request.to,
    },
    "Order transitioned",
  );
}

/**
 * Runs in the caller's transaction. Locks the order, decides, writes the order,
 * the event and the outbox event. The caller's actor check plus the lifecycle
 * decision is the authorization, so every write overrides collection access.
 */
export async function applyOrderTransition(
  req: PayloadRequest,
  request: TransitionRequest,
): Promise<{ from: OrderStatus; openedRefund: OpenedRefund | null; order: Order } | { refused: TransitionRefusal }> {
  const locked = await lockOrderForUpdate(req, request.orderId);

  if (!locked) throw new Error("ORDER_NOT_FOUND");
  // The lock returns no snapshot; the read under the lock sees the provider and a code set earlier.
  const current = await req.payload.findByID({ collection: "orders", depth: 0, id: request.orderId, overrideAccess: true, req, });
  const from = orderEntity.fields.status.schema.parse(locked.status);
  const decision = decideTransition({
    actor: request.actor,
    from,
    hasVerifyingAttempt: await hasVerifyingAttempt(req, request.orderId),
    // Orders placed before phase 09 have a null provider and ship without a code.
    shippingProvider: current.shippingMethodSnapshot.provider ?? null,
    to: request.to,
    trackingCode: request.trackingCode ?? current.trackingCode ?? null,
  });

  if (!decision.allowed) return { refused: decision.reason, };
  const openedRefund = decision.opensRefund ? await openCancellationRefund(req, request) : null;

  const order = await req.payload.update({
    collection: "orders",
    data: transitionData(request, new Date().toISOString()),
    id: request.orderId,
    overrideAccess: true,
    req,
  });

  if (decision.closesAttempts) await closeOpenAttempts(req, request.orderId);
  if (decision.releasesStock) {
    // The lifecycle releases stock only when an order closes.
    if (!isClosingTarget(request.to)) throw new Error("STOCK_RELEASE_TARGET_INVALID");
    await releaseOrderStock(req, {
      actor: { id: request.actorId, type: request.actor.kind, },
      orderId: request.orderId,
      reason: releaseReason(request.to),
    });
  }
  await req.payload.create({
    collection: "order-events",
    data: {
      actorId: request.actorId,
      actorName: request.actorName,
      actorType: request.actor.kind,
      metadata: { reason: request.reason, },
      order: request.orderId,
      type: request.to,
    },
    overrideAccess: true,
    req,
  });

  if (writesOutboxEvent(request.to)) {
    await req.payload.create({
      collection: "outbox-events",
      data: {
        aggregate: "order",
        aggregateId: String(request.orderId),
        nextAttemptAt: new Date().toISOString(),
        payload: { orderId: request.orderId, },
        status: "pending",
        type: `order.${request.to}`,
      },
      overrideAccess: true,
      req,
    });
  }

  return { from, openedRefund, order, };
}
