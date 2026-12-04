import { match, P } from "ts-pattern";

export type OrderStatus =
  | "pending-payment"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "expired";

export type LifecycleActor =
  | { kind: "customer" }
  | { kind: "staff"; role: "admin" | "employee" }
  | { kind: "system" };

export type TransitionTarget = "paid" | "processing" | "shipped" | "delivered" | "cancelled" | "expired";

export type TransitionRefusal =
  | "invalid-transition"
  | "forbidden"
  | "payment-in-progress"
  | "policy"
  | "tracking-required";

export type TransitionDecision =
  | { allowed: true; closesAttempts: boolean; opensRefund: boolean; releasesStock: boolean }
  | { allowed: false; reason: TransitionRefusal };

export type CustomerCancelUntil = "pending-payment" | "paid";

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
    // Every pair that the table does not list is invalid.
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

export function decideTransition(input: TransitionInput): TransitionDecision {
  const rule = ruleFor(input.from, input.to);

  if (rule === null) return invalid;

  if (!rule.actors.some((allowed) => actorMatches(input.actor, allowed))) return refuse("forbidden");

  const closesOrder = input.to === "cancelled" || input.to === "expired";

  if (closesOrder && input.hasVerifyingAttempt) return refuse("payment-in-progress");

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

export function customerActions(input: {
  status: OrderStatus;
  customerCancelUntil: CustomerCancelUntil;
  hasVerifyingAttempt: boolean;
}): Array<"cancel" | "pay"> {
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

  return match(input.status)
    .with("pending-payment", () => (input.hasVerifyingAttempt ? [] : (["pay", "cancel"] as Array<"cancel" | "pay">)))
    .with("paid", () => (canCancel() ? (["cancel"] as Array<"cancel" | "pay">) : []))
    .with(P.union("processing", "shipped", "delivered", "cancelled", "expired"), () => [])
    .exhaustive();
}
