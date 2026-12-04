import type { PayloadRequest } from "payload";

import { orderEntity } from "@repo/schema/orders/order";
import { match, P } from "ts-pattern";

import type { Order } from "../../generated/payload-types";
import type { CommercePolicy, CustomerCancelUntil } from "../settings/commerce-policy";
import type { SummaryContext } from "./order-projection";

import { writeCmsEvent } from "../../lib/logging";
import { lockOrderForUpdate } from "../../lib/postgres-transaction";
import { isStaff } from "../access";
import { releaseOrderStock } from "../catalog/stock";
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

/**
 * Until P06-T5 opens refunds, a paid order is not cancellable by its customer:
 * the refund path refuses every refund-opening cancel, so advertising it would
 * ship a button that always fails. P06-T5 returns `policy.cancellation.customerCancelUntil`.
 */
export function effectiveCustomerCancelUntil(_policy: CommercePolicy): CustomerCancelUntil {
  return "pending-payment";
}

export function orderSummaryContext(
  policy: CommercePolicy,
  hasVerifyingAttempt: boolean,
  needsRefundDestination: boolean,
): SummaryContext {
  return { customerCancelUntil: effectiveCustomerCancelUntil(policy), hasVerifyingAttempt, needsRefundDestination, };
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

/** The milestone log of a transition. Call it after the caller's transaction commits. */
export function logOrderTransitioned(request: TransitionRequest, from: OrderStatus): void {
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
): Promise<{ from: OrderStatus; order: Order } | { refused: TransitionRefusal }> {
  const locked = await lockOrderForUpdate(req, request.orderId);

  if (!locked) throw new Error("ORDER_NOT_FOUND");
  const policy = await readCommercePolicy(req);
  const from = orderEntity.fields.status.schema.parse(locked.status);
  const decision = decideTransition({
    actor: request.actor,
    customerCancelUntil: effectiveCustomerCancelUntil(policy),
    from,
    hasVerifyingAttempt: await hasVerifyingAttempt(req, request.orderId),
    // Orders carry no shipping provider until P09.
    shippingProvider: null,
    to: request.to,
    trackingCode: request.trackingCode ?? null,
  });

  if (!decision.allowed) return { refused: decision.reason, };
  // P06-T5 replaces this refusal with the call to openRefund.
  if (decision.opensRefund) return { refused: "policy", };

  const order = await req.payload.update({
    collection: "orders",
    data: request.to === "cancelled"
      ? { cancellationReason: request.reason ?? null, cancelledAt: new Date().toISOString(), status: request.to, }
      : { status: request.to, },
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

  return { from, order, };
}
