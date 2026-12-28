import type { staffOrderActions } from "@repo/contracts/cms";
import type { shippingProviders } from "@repo/schema/checkout/shipping-method";
import type { orderCustomerActions, orderStatuses } from "@repo/schema/orders/order";

import { match, P } from "ts-pattern";

import type { CustomerCancelUntil } from "@/modules/settings";

export type OrderStatus = (typeof orderStatuses)[number];

export type ShippingProvider = (typeof shippingProviders)[number];

/** A customer actor carries the cancellation deadline that binds it; staff and system actors are not bound by one. */
export type LifecycleActor =
  | { cancelUntil: CustomerCancelUntil; kind: "customer" }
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
  hasVerifyingAttempt: boolean;
  shippingProvider: ShippingProvider | null;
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
    .with(P.union("post", "tipax", "freight", "other"), () => !hasTracking)
    .exhaustive();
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
    input.actor.cancelUntil !== "paid"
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

export type StaffAction = (typeof staffOrderActions)[number];

type StaffTarget = Extract<TransitionTarget, "processing" | "shipped" | "delivered" | "cancelled">;

/** The staff targets in the order the panel offers them. */
const STAFF_TARGETS: readonly StaffTarget[] = ["processing", "shipped", "delivered", "cancelled"];

function staffActionOf(target: StaffTarget): StaffAction {
  return match(target)
    .with("cancelled", () => "cancel" as const)
    .with(P.union("processing", "shipped", "delivered"), (forward) => forward)
    .exhaustive();
}

/** Whether staff are offered the move; a missing tracking code is asked for in the form, so it does not hide the move. */
function isOffered(decision: TransitionDecision): boolean {
  return match(decision)
    .with({ allowed: true }, () => true)
    .with({ allowed: false, reason: "tracking-required" }, () => true)
    .with({ allowed: false, reason: P.union("invalid-transition", "forbidden", "payment-in-progress", "policy") }, () => false)
    .exhaustive();
}

/** Whether staff may set the tracking code in the given status; on a shipped order the write is a correction. */
export function trackingCodeWrite(status: OrderStatus): { correction: boolean } | null {
  return match(status)
    .with("processing", () => ({ correction: false }))
    .with("shipped", () => ({ correction: true }))
    .with(P.union("pending-payment", "paid", "delivered", "cancelled", "expired"), () => null)
    .exhaustive();
}

/**
 * What a staff member may do with an order. The moves come from the lifecycle rules; no other rule source exists.
 * A shipped order also offers the correction of its tracking code; before that, the code goes with the shipping itself.
 */
export function staffActions(input: {
  hasVerifyingAttempt: boolean;
  role: "admin" | "employee";
  shippingProvider: ShippingProvider | null;
  status: OrderStatus;
}): { actions: StaffAction[]; trackingRequired: boolean } {
  const decide = (to: StaffTarget) =>
    decideTransition({
      actor: { kind: "staff", role: input.role },
      from: input.status,
      hasVerifyingAttempt: input.hasVerifyingAttempt,
      shippingProvider: input.shippingProvider,
      to,
      trackingCode: null,
    });
  const shipped = decide("shipped");

  return {
    actions: [
      ...STAFF_TARGETS.filter((to) => isOffered(decide(to))).map(staffActionOf),
      ...(trackingCodeWrite(input.status)?.correction ? ["set-tracking-code" as const] : []),
    ],
    trackingRequired: !shipped.allowed && shipped.reason === "tracking-required",
  };
}

export type CustomerAction = (typeof orderCustomerActions)[number];

export function customerActions(input: {
  status: OrderStatus;
  customerCancelUntil: CustomerCancelUntil;
  hasVerifyingAttempt: boolean;
  needsRefundDestination: boolean;
  /** Whether the shop would take a request to send something back now; the rule belongs to the returns. */
  takesReturns: boolean;
}): CustomerAction[] {
  const canCancel = (): boolean =>
    decideTransition({
      actor: { cancelUntil: input.customerCancelUntil, kind: "customer" },
      from: input.status,
      to: "cancelled",
      hasVerifyingAttempt: input.hasVerifyingAttempt,
      shippingProvider: null,
      trackingCode: null,
    }).allowed;

  const lifecycleActions = match(input.status)
    .with("pending-payment", () => (input.hasVerifyingAttempt ? [] : (["pay", "cancel"] as CustomerAction[])))
    .with("paid", () => (canCancel() ? (["cancel"] as CustomerAction[]) : []))
    .with(P.union("processing", "shipped", "delivered", "cancelled", "expired"), () => [])
    .exhaustive();
  const returnActions: CustomerAction[] = input.takesReturns ? ["request-return"] : [];
  // A verification incident can open a refund on an order in any status, so every status takes a destination.
  const refundActions: CustomerAction[] = input.needsRefundDestination ? ["submit-refund-destination"] : [];

  return [...lifecycleActions, ...returnActions, ...refundActions];
}
