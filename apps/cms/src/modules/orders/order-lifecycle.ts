import type { orderStatuses } from "@repo/schema/orders/order";

import { match, P } from "ts-pattern";

import type { CustomerCancelUntil } from "../settings/commerce-policy";

export type OrderStatus = (typeof orderStatuses)[number];

export type LifecycleActor =
  | { kind: "customer" }
  | { kind: "staff"; role: "admin" | "employee" }
  | { kind: "system" };

export type TransitionTarget = "paid" | "processing" | "shipped" | "delivered" | "cancelled" | "expired";

/** A target that closes the order. */
export type ClosingTarget = Extract<TransitionTarget, "cancelled" | "expired">;

export type TransitionRefusal =
  | "invalid-transition"
  | "forbidden"
  | "payment-in-progress"
  | "policy"
  | "tracking-required";

export type TransitionDecision =
  | { allowed: true; closesAttempts: boolean; opensRefund: boolean; releasesStock: boolean }
  | { allowed: false; reason: TransitionRefusal };

export type TransitionInput = {
  actor: LifecycleActor;
  from: OrderStatus;
  to: TransitionTarget;
  customerCancelUntil: CustomerCancelUntil;
  hasVerifyingAttempt: boolean;
  shippingProvider: string | null;
  trackingCode: string | null;
};

type AllowedActor = "customer" | "system" | "admin" | "staff";

type TransitionRule = {
  actors: readonly AllowedActor[];
  closesAttempts: boolean;
  opensRefund: boolean;
  releasesStock: boolean;
};

const NO_EFFECTS = { closesAttempts: false, opensRefund: false, releasesStock: false } as const;
const CLOSES_ATTEMPTS_AND_RELEASES = { closesAttempts: true, opensRefund: false, releasesStock: true } as const;
const OPENS_REFUND_AND_RELEASES = { closesAttempts: false, opensRefund: true, releasesStock: true } as const;

const invalid: TransitionDecision = { allowed: false, reason: "invalid-transition" };

function refuse(reason: TransitionRefusal): TransitionDecision {
  return { allowed: false, reason };
}

function ruleFor(from: OrderStatus, to: TransitionTarget): TransitionRule | null {
  return match({ from, to })
    .with({ from: "pending-payment", to: "paid" }, () => ({ actors: ["system"] as const, ...NO_EFFECTS }))
    .with({ from: "pending-payment", to: "cancelled" }, () => ({
      actors: ["customer", "staff"] as const,
      ...CLOSES_ATTEMPTS_AND_RELEASES,
    }))
    .with({ from: "pending-payment", to: "expired" }, () => ({
      actors: ["system"] as const,
      ...CLOSES_ATTEMPTS_AND_RELEASES,
    }))
    .with({ from: "paid", to: "processing" }, () => ({ actors: ["staff"] as const, ...NO_EFFECTS }))
    .with({ from: "paid", to: "cancelled" }, () => ({
      actors: ["customer", "admin"] as const,
      ...OPENS_REFUND_AND_RELEASES,
    }))
    .with({ from: "processing", to: "shipped" }, () => ({ actors: ["staff"] as const, ...NO_EFFECTS }))
    .with({ from: "processing", to: "cancelled" }, () => ({
      actors: ["admin"] as const,
      ...OPENS_REFUND_AND_RELEASES,
    }))
    .with({ from: "shipped", to: "delivered" }, () => ({ actors: ["staff"] as const, ...NO_EFFECTS }))
    // The transition table is intentionally sparse: it lists only the allowed pairs. Every
    // other from/to pair is an invalid transition, so the input is open by design here.
    .otherwise(() => null);
}

function actorMatches(actor: LifecycleActor, allowed: AllowedActor): boolean {
  return match(allowed)
    .with("customer", () => actor.kind === "customer")
    .with("system", () => actor.kind === "system")
    .with("staff", () => actor.kind === "staff")
    .with("admin", () => actor.kind === "staff" && actor.role === "admin")
    .exhaustive();
}

function needsTrackingCode(input: TransitionInput): boolean {
  const provider = input.shippingProvider;
  const hasTracking = (input.trackingCode ?? "").trim() !== "";

  return match(provider)
    .with(P.nullish, "pickup", "courier", () => false)
    .otherwise(() => !hasTracking); // The provider code is open: any other provider ships with a tracking code.
}

export function isClosingTarget(to: TransitionTarget): to is ClosingTarget {
  return match(to)
    .with(P.union("cancelled", "expired"), () => true)
    .with(P.union("paid", "processing", "shipped", "delivered"), () => false)
    .exhaustive();
}

export function decideTransition(input: TransitionInput): TransitionDecision {
  const rule = ruleFor(input.from, input.to);

  if (rule === null) return invalid;

  if (!rule.actors.some((allowed) => actorMatches(input.actor, allowed))) return refuse("forbidden");

  if (isClosingTarget(input.to) && input.hasVerifyingAttempt) return refuse("payment-in-progress");

  if (
    input.actor.kind === "customer" &&
    input.from === "paid" &&
    input.to === "cancelled" &&
    input.customerCancelUntil !== "paid"
  ) {
    return refuse("policy");
  }

  if (input.to === "shipped" && needsTrackingCode(input)) return refuse("tracking-required");

  return {
    allowed: true,
    closesAttempts: rule.closesAttempts,
    opensRefund: rule.opensRefund,
    releasesStock: rule.releasesStock,
  };
}

export type CustomerAction = "cancel" | "pay" | "submit-refund-destination";

export function customerActions(input: {
  status: OrderStatus;
  customerCancelUntil: CustomerCancelUntil;
  hasVerifyingAttempt: boolean;
  needsRefundDestination: boolean;
}): CustomerAction[] {
  const canCancel = (): boolean =>
    decideTransition({
      actor: { kind: "customer" },
      from: input.status,
      to: "cancelled",
      customerCancelUntil: input.customerCancelUntil,
      hasVerifyingAttempt: input.hasVerifyingAttempt,
      shippingProvider: null,
      trackingCode: null,
    }).allowed;

  const lifecycleActions = match(input.status)
    .with("pending-payment", () => (input.hasVerifyingAttempt ? [] : (["pay", "cancel"] as CustomerAction[])))
    .with("paid", () => (canCancel() ? (["cancel"] as CustomerAction[]) : []))
    .with(P.union("processing", "shipped", "delivered", "cancelled", "expired"), () => [])
    .exhaustive();
  // A verification incident can open a refund on an order in any status, so every status takes a destination.
  const refundActions = match(input.status)
    .with(
      P.union("pending-payment", "paid", "processing", "shipped", "delivered", "cancelled", "expired"),
      () => (input.needsRefundDestination ? (["submit-refund-destination"] as CustomerAction[]) : []),
    )
    .exhaustive();

  return [...lifecycleActions, ...refundActions];
}
