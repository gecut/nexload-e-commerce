import type { PayloadRequest } from "payload";

import { orderEntity } from "@repo/schema/orders/order";
import { match, P } from "ts-pattern";

import type { Order } from "../../generated/payload-types";
import type { CommercePolicy } from "../settings/commerce-policy";
import type { SummaryContext } from "./order-projection";

import { writeCmsEvent } from "../../lib/logging";
import { lockOrderForUpdate } from "../../lib/postgres-transaction";
import { isStaff } from "../access";
import { releaseOrderStock } from "../catalog/stock";
import { logRefundMilestone, openRefund, type RefundActor, remainingRefundable, SYSTEM_REFUND_ACTOR } from "../payments/refunds";
import { readCommercePolicy } from "../settings/commerce-policy";
import {
  type ClosingTarget,
  decideTransition,
  isClosingTarget,
  type LifecycleActor,
  type OrderStatus,
  type TransitionRefusal,
  type TransitionTarget,
} from "./order-lifecycle";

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

export function orderSummaryContext(
  policy: CommercePolicy,
  state: { needsRefundDestination: boolean; verifying: boolean },
): SummaryContext {
  return {
    customerCancelUntil: policy.cancellation.customerCancelUntil,
    hasVerifyingAttempt: state.verifying,
    needsRefundDestination: state.needsRefundDestination,
  };
}

/** Whether a gateway verification of the order is running; the lease is ignored until the attempt is final. */
export async function hasVerifyingAttempt(req: PayloadRequest, orderId: number): Promise<boolean> {
  const verifying = await req.payload.count({
    collection: "payment-attempts",
    // The lifecycle also runs in the scheduled expiry job, which has no user; the invariant must see every attempt.
    overrideAccess: true,
    req,
    where: {
      and: [
        { "payment.order": { equals: orderId, }, },
        { status: { equals: "verifying", }, }
      ],
    },
  });

  return verifying.totalDocs > 0;
}

/** The orders among `orderIds` that have a verifying attempt, in one query. */
export async function verifyingOrderIds(req: PayloadRequest, orderIds: number[]): Promise<Set<number>> {
  if (orderIds.length === 0) return new Set();
  const attempts = await req.payload.find({
    collection: "payment-attempts",
    depth: 1,
    overrideAccess: false,
    pagination: false,
    req,
    where: {
      and: [
        { "payment.order": { in: orderIds, }, },
        { status: { equals: "verifying", }, }
      ],
    },
  });

  return new Set(attempts.docs.flatMap((attempt) => (
    typeof attempt.payment === "number"
      ? []
      : [typeof attempt.payment.order === "number" ? attempt.payment.order : attempt.payment.order.id]
  )));
}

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

async function closeOpenAttempts(req: PayloadRequest, orderId: number): Promise<void> {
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
    collection: "payment-attempts",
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

type OpenedRefund = { paymentId: number; refundId: number };

/**
 * Opens a refund of what the order's payment still has refundable. The order is locked by the caller;
 * `remainingRefundable` locks the payment. An order with no payment, or nothing left to refund, opens none.
 */
async function openCancellationRefund(req: PayloadRequest, request: TransitionRequest): Promise<OpenedRefund | null> {
  const payments = await req.payload.find({
    collection: "payments",
    depth: 0,
    // `payments.order` is unique: an order has at most one payment.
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

export type TrackingCodeRefusal = "conflict" | "not-found";

/**
 * Sets or corrects the tracking code of a `processing` or `shipped` order in the caller's transaction.
 * A correction of a shipped order writes a `shipped` order event and no outbox row, so no second SMS is sent.
 */
export async function applyTrackingCode(
  req: PayloadRequest,
  request: { actor: NonNullable<ReturnType<typeof staffActor>>; orderId: number; trackingCode: string },
): Promise<{ correction: boolean; order: Order } | { refused: TrackingCodeRefusal }> {
  const locked = await lockOrderForUpdate(req, request.orderId);

  if (!locked) return { refused: "not-found", };
  const write = match(orderEntity.fields.status.schema.parse(locked.status))
    .with("processing", () => ({ correction: false, }))
    .with("shipped", () => ({ correction: true, }))
    .with(P.union("pending-payment", "paid", "delivered", "cancelled", "expired"), () => ({ refused: "conflict" as const, }))
    .exhaustive();

  if ("refused" in write) return write;
  const { correction, } = write;
  const order = await req.payload.update({
    collection: "orders",
    data: { trackingCode: request.trackingCode, },
    id: request.orderId,
    // `trackingCode` is locked for panel edits; the staff check of the caller is the authorization.
    overrideAccess: true,
    req,
  });

  if (correction) {
    await req.payload.create({
      collection: "order-events",
      data: {
        actorId: request.actor.actorId,
        actorName: request.actor.actorName,
        actorType: request.actor.actor.kind,
        metadata: { correction: true, trackingCode: request.trackingCode, },
        order: request.orderId,
        type: "shipped",
      },
      overrideAccess: true,
      req,
    });
  }

  return { correction, order, };
}

/** The milestone log of a tracking code write. Call it after the caller's transaction commits; the code is not logged. */
export function logTrackingCodeSet(orderId: number, correction: boolean): void {
  writeCmsEvent("success", { correction, event: "order.tracking-code.set", orderId, }, "Order tracking code set");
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
  const policy = await readCommercePolicy(req);
  const from = orderEntity.fields.status.schema.parse(locked.status);
  const decision = decideTransition({
    actor: request.actor,
    customerCancelUntil: policy.cancellation.customerCancelUntil,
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
