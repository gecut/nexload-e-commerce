import type { PayloadRequest } from "payload";

import { match, P } from "ts-pattern";

import { cancelOpenInvoices, capturedAmount, customOrderBalance, customOrderInvoiceRefs, customOrderPayments, ensureTargetInvoice, isStaff, lockCustomOrderForUpdate, writeCmsEvent } from "@/shared/lib";

import type { CustomOrder } from "../../generated/payload-types";

import { hasVerifyingCustomOrderAttempt } from "./_payment-state.service";
import {
  type CustomOrderActor,
  type CustomOrderRefusal,
  type CustomOrderStatus,
  type CustomOrderTarget,
  decideCustomOrderTransition,
} from "./lifecycle.service";

export type CustomOrderTransitionRequest = {
  actor: CustomOrderActor;
  actorId: string | null;
  actorName: string;
  customOrderId: number;
  metadata?: Record<string, unknown>;
  reason?: string;
  to: CustomOrderTarget;
  trackingCode?: string;
};

/** An acting staff member as the custom-order lifecycle and its events see them. */
export type CustomOrderStaff = {
  actor: Extract<CustomOrderActor, { kind: "staff" }>;
  actorId: string;
  actorName: string;
};

type StaffUser = { firstName?: string | null; id: number | string; lastName?: string | null; role: "admin" | "employee" };

/** An active staff user: `isStaff` checks the collection, the role and the status. */
function isStaffUser(user: unknown): user is StaffUser {
  return isStaff(user);
}

/** The custom-order actor of an active staff user; null for anyone else. */
export function customOrderStaff(user: unknown): CustomOrderStaff | null {
  if (!isStaffUser(user)) return null;

  return {
    actor: { kind: "staff", role: user.role, },
    actorId: String(user.id),
    actorName: [user.firstName, user.lastName].filter(Boolean).join(" ") || "کارمند",
  };
}

type OutboxType = "custom-order.deposit-paid" | "custom-order.balance-ready" | "custom-order.shipped";

/** The customer notification a status starts; `awaiting-balance` is reached only when a balance is due. */
function outboxTypeOf(to: CustomOrderTarget): OutboxType | null {
  return match(to)
    .with("deposit-paid", () => "custom-order.deposit-paid" as const)
    .with("awaiting-balance", () => "custom-order.balance-ready" as const)
    .with("shipped", () => "custom-order.shipped" as const)
    .with(P.union("design-review", "in-production", "ready-to-ship", "delivered", "cancelled", "expired"), () => null)
    .exhaustive();
}

/** The custom-order fields a transition writes besides the status: the cancel reason and the shipment times and code. */
function transitionData(to: CustomOrderTarget, request: CustomOrderTransitionRequest, now: string): Partial<CustomOrder> {
  return match(to)
    .with("cancelled", (status) => ({ cancellationReason: request.reason ?? null, cancelledAt: now, status, }))
    .with("shipped", (status) => ({
      shippedAt: now,
      status,
      ...(request.trackingCode === undefined ? {} : { trackingCode: request.trackingCode, }),
    }))
    .with("delivered", (status) => ({ deliveredAt: now, status, }))
    .with(
      P.union("deposit-paid", "design-review", "in-production", "awaiting-balance", "ready-to-ship", "expired"),
      (status) => ({ status, }),
    )
    .exhaustive();
}

/** Cancels the open SDK invoices of the custom order, and the legacy attempts that have not reached the verification. */
async function closeOpenAttempts(req: PayloadRequest, customOrderId: number): Promise<void> {
  await cancelOpenInvoices(req, customOrderInvoiceRefs(customOrderId));
  const payments = await customOrderPayments(req, customOrderId);

  if (payments.length === 0) return;
  await req.payload.update({
    collection: "legacy-payment-attempts",
    data: { status: "cancelled", },
    overrideAccess: true,
    req,
    where: {
      and: [
        { payment: { in: payments.map((payment) => payment.id), }, },
        { status: { in: ["created", "redirected"], }, }
      ],
    },
  });
}

/** The milestone log of a transition. Call it after the caller's transaction commits. */
export function logCustomOrderTransitioned(
  request: CustomOrderTransitionRequest,
  transition: { from: CustomOrderStatus; to: CustomOrderTarget },
): void {
  writeCmsEvent(
    "success",
    {
      actorKind: request.actor.kind,
      customOrderId: request.customOrderId,
      event: "custom-order.lifecycle.transitioned",
      from: transition.from,
      to: transition.to,
    },
    "Custom order transitioned",
  );
}

/**
 * Runs in the caller's transaction. Locks the custom order, computes its balance under the lock, decides, then
 * writes the custom order, the event and the outbox row. The caller's actor check plus the lifecycle decision is
 * the authorization, so every write overrides collection access. The decided target may differ from the requested
 * one: a production that owes no balance goes straight to `ready-to-ship`.
 */
export async function applyCustomOrderTransition(
  req: PayloadRequest,
  request: CustomOrderTransitionRequest,
): Promise<{ customOrder: CustomOrder; from: CustomOrderStatus; to: CustomOrderTarget } | { refused: CustomOrderRefusal }> {
  const locked = await lockCustomOrderForUpdate(req, request.customOrderId);

  if (!locked) throw new Error("CUSTOM_ORDER_NOT_FOUND");
  // The lock returns no snapshot; the read under the lock sees the provider and a code set earlier.
  const current = await req.payload.findByID({
    collection: "custom-orders",
    depth: 0,
    id: request.customOrderId,
    overrideAccess: true,
    req,
  });
  const from = locked.status;
  const balance = customOrderBalance(locked, capturedAmount(await customOrderPayments(req, locked.id), "deposit"));
  const decision = decideCustomOrderTransition({
    actor: request.actor,
    balance,
    from,
    hasVerifyingAttempt: await hasVerifyingCustomOrderAttempt(req, locked.id),
    reason: request.reason ?? null,
    shippingProvider: current.shippingMethodSnapshot.provider ?? null,
    to: request.to,
    trackingCode: request.trackingCode ?? current.trackingCode ?? null,
  });

  if (!decision.allowed) return { refused: decision.reason, };
  const { to, } = decision;
  const customOrder = await req.payload.update({
    collection: "custom-orders",
    data: transitionData(to, request, new Date().toISOString()),
    id: locked.id,
    overrideAccess: true,
    req,
  });

  if (decision.closesAttempts) await closeOpenAttempts(req, locked.id);
  // The lifecycle reaches `awaiting-balance` only when a balance is due; the customer pays it through this invoice.
  if (to === "awaiting-balance") {
    await ensureTargetInvoice(req, { customOrderId: locked.id, purpose: "balance", targetType: "custom-order", });
  }
  await req.payload.create({
    collection: "custom-order-events",
    data: {
      actor: request.actor.kind,
      actorId: request.actorId,
      actorName: request.actorName,
      customOrder: locked.id,
      fromStatus: from,
      metadata: { ...request.metadata, ...(to === request.to ? {} : { requested: request.to, balance, }), },
      note: request.reason ?? null,
      toStatus: to,
      type: to,
    },
    // Deliberate overrideAccess exception: custom-order events have no create access; the caller checked the actor.
    overrideAccess: true,
    req,
  });
  const outboxType = outboxTypeOf(to);

  if (outboxType) {
    await req.payload.create({
      collection: "outbox-events",
      data: {
        aggregate: "custom-order",
        aggregateId: String(locked.id),
        nextAttemptAt: new Date().toISOString(),
        payload: { customOrderId: locked.id, },
        status: "pending",
        type: outboxType,
      },
      overrideAccess: true,
      req,
    });
  }

  return { customOrder, from, to, };
}
