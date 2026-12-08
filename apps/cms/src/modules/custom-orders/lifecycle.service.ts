import type { shippingProviders } from "@repo/schema/checkout/shipping-method";
import type { customOrderStatuses } from "@repo/schema/custom-orders/custom-order";

import { match, P } from "ts-pattern";

export type CustomOrderStatus = (typeof customOrderStatuses)[number];

export type ShippingProvider = (typeof shippingProviders)[number];

export type CustomOrderActor = { kind: "staff"; role: "admin" | "employee" } | { kind: "system" };

export type CustomOrderTarget = Exclude<CustomOrderStatus, "awaiting-deposit">;

export type CustomOrderRefusal =
  | "invalid-transition"
  | "forbidden"
  | "payment-in-progress"
  | "tracking-required"
  | "reason-required";

export type CustomOrderTransitionDecision =
  | { allowed: true; to: CustomOrderTarget; closesAttempts: boolean; notifies: "balance-ready" | "shipped" | null }
  | { allowed: false; reason: CustomOrderRefusal };

export type CustomOrderTransitionInput = {
  actor: CustomOrderActor;
  from: CustomOrderStatus;
  to: CustomOrderTarget;
  hasVerifyingAttempt: boolean;
  balance: number;
  reason: string | null;
  shippingProvider: ShippingProvider | null;
  trackingCode: string | null;
};

type AllowedActor = "system" | "staff" | "admin";

type TransitionRule = {
  actors: readonly AllowedActor[];
  closesAttempts: boolean;
  notifies: "balance-ready" | "shipped" | null;
};

const NO_EFFECTS = { closesAttempts: false, notifies: null } as const;

const invalid: CustomOrderTransitionDecision = { allowed: false, reason: "invalid-transition" };

function refuse(reason: CustomOrderRefusal): CustomOrderTransitionDecision {
  return { allowed: false, reason };
}

function ruleFor(from: CustomOrderStatus, to: CustomOrderTarget): TransitionRule | null {
  return match({ from, to })
    .with({ from: "awaiting-deposit", to: "deposit-paid" }, () => ({
      actors: ["system"] as const,
      ...NO_EFFECTS,
    }))
    .with({ from: "awaiting-deposit", to: "expired" }, () => ({
      actors: ["system"] as const,
      closesAttempts: true,
      notifies: null,
    }))
    .with({ from: "deposit-paid", to: "design-review" }, () => ({
      actors: ["staff"] as const,
      ...NO_EFFECTS,
    }))
    .with({ from: "design-review", to: "in-production" }, () => ({
      actors: ["staff"] as const,
      ...NO_EFFECTS,
    }))
    .with({ from: "in-production", to: "awaiting-balance" }, () => ({
      actors: ["staff"] as const,
      closesAttempts: false,
      notifies: "balance-ready" as const,
    }))
    .with({ from: "awaiting-balance", to: "ready-to-ship" }, () => ({
      actors: ["system"] as const,
      ...NO_EFFECTS,
    }))
    .with({ from: "ready-to-ship", to: "shipped" }, () => ({
      actors: ["staff"] as const,
      closesAttempts: false,
      notifies: "shipped" as const,
    }))
    .with({ from: "shipped", to: "delivered" }, () => ({
      actors: ["staff"] as const,
      ...NO_EFFECTS,
    }))
    .with({ from: P.union("awaiting-deposit", "awaiting-balance"), to: "cancelled" }, () => ({
      actors: ["admin"] as const,
      closesAttempts: true,
      notifies: null,
    }))
    .with({ from: P.union("deposit-paid", "design-review", "in-production", "ready-to-ship"), to: "cancelled" }, () => ({
      actors: ["admin"] as const,
      ...NO_EFFECTS,
    }))
    // The transition table is intentionally sparse: it lists only the allowed pairs. Every
    // other from/to pair is an invalid transition, so the input is open by design here.
    .otherwise(() => null);
}

function actorMatches(actor: CustomOrderActor, allowed: AllowedActor): boolean {
  return match(allowed)
    .with("system", () => actor.kind === "system")
    .with("staff", () => actor.kind === "staff")
    .with("admin", () => actor.kind === "staff" && actor.role === "admin")
    .exhaustive();
}

function isClosingTarget(to: CustomOrderTarget): boolean {
  return match(to)
    .with(P.union("cancelled", "expired"), () => true)
    .with(
      P.union(
        "deposit-paid",
        "design-review",
        "in-production",
        "awaiting-balance",
        "ready-to-ship",
        "shipped",
        "delivered",
      ),
      () => false,
    )
    .exhaustive();
}

function needsTrackingCode(input: CustomOrderTransitionInput): boolean {
  const hasTracking = (input.trackingCode ?? "").trim() !== "";

  return match(input.shippingProvider)
    .with(P.nullish, "pickup", "courier", () => false)
    .with(P.union("post", "tipax", "freight", "other"), () => !hasTracking)
    .exhaustive();
}

/** Pure lifecycle transition decider for custom orders. */
export function decideCustomOrderTransition(input: CustomOrderTransitionInput): CustomOrderTransitionDecision {
  const rule = ruleFor(input.from, input.to);

  if (rule === null) return invalid;

  if (!rule.actors.some((allowed) => actorMatches(input.actor, allowed))) return refuse("forbidden");

  if (isClosingTarget(input.to) && input.hasVerifyingAttempt) return refuse("payment-in-progress");

  if (input.to === "cancelled" && (input.reason ?? "").trim() === "") return refuse("reason-required");

  if (input.to === "shipped" && needsTrackingCode(input)) return refuse("tracking-required");

  if (input.from === "in-production" && input.to === "awaiting-balance" && input.balance <= 0) {
    return {
      allowed: true,
      closesAttempts: false,
      notifies: null,
      to: "ready-to-ship",
    };
  }

  return {
    allowed: true,
    closesAttempts: rule.closesAttempts,
    notifies: rule.notifies,
    to: input.to,
  };
}

/** Whether the actor may add a price adjustment to a custom order in the given status. */
export function canAddAdjustment(status: CustomOrderStatus, actor: CustomOrderActor): boolean {
  if (actor.kind !== "staff" || actor.role !== "admin") return false;

  return match(status)
    .with(P.union("deposit-paid", "design-review", "in-production"), () => true)
    .with(
      P.union("awaiting-deposit", "awaiting-balance", "ready-to-ship", "shipped", "delivered", "cancelled", "expired"),
      () => false,
    )
    .exhaustive();
}

/** Whether staff may replace an artwork file in the given status: until production ends, never on a closed order. */
export function acceptsFileReplacement(status: CustomOrderStatus): boolean {
  return match(status)
    .with(P.union("awaiting-deposit", "deposit-paid", "design-review", "in-production"), () => true)
    .with(P.union("awaiting-balance", "ready-to-ship", "shipped", "delivered", "cancelled", "expired"), () => false)
    .exhaustive();
}

/** Whether staff may set the tracking code in the given status; on a shipped order the write is a correction. */
export function trackingCodeWrite(status: CustomOrderStatus): { correction: boolean } | null {
  return match(status)
    .with("ready-to-ship", () => ({ correction: false }))
    .with("shipped", () => ({ correction: true }))
    .with(
      P.union(
        "awaiting-deposit",
        "deposit-paid",
        "design-review",
        "in-production",
        "awaiting-balance",
        "delivered",
        "cancelled",
        "expired",
      ),
      () => null,
    )
    .exhaustive();
}

const STAFF_TARGETS: readonly CustomOrderTarget[] = [
  "design-review",
  "in-production",
  "awaiting-balance",
  "shipped",
  "delivered",
  "cancelled",
];

function isOffered(decision: CustomOrderTransitionDecision): boolean {
  return match(decision)
    .with({ allowed: true }, () => true)
    .with({ allowed: false, reason: P.union("tracking-required", "reason-required") }, () => true)
    .with({ allowed: false, reason: P.union("invalid-transition", "forbidden", "payment-in-progress") }, () => false)
    .exhaustive();
}

/** The lifecycle transition targets a staff member may invoke from the given status. */
export function staffCustomOrderActions(status: CustomOrderStatus, role: "admin" | "employee"): CustomOrderTarget[] {
  return STAFF_TARGETS.filter((to) =>
    isOffered(
      decideCustomOrderTransition({
        actor: { kind: "staff", role },
        balance: 1,
        from: status,
        hasVerifyingAttempt: false,
        reason: null,
        shippingProvider: null,
        to,
        trackingCode: null,
      }),
    ),
  );
}
