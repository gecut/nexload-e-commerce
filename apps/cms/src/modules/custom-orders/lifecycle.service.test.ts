import assert from "node:assert/strict";
import test from "node:test";

import {
  canAddAdjustment,
  type CustomOrderActor,
  type CustomOrderStatus,
  type CustomOrderTarget,
  decideCustomOrderTransition,
  staffCustomOrderActions,
} from "./lifecycle.service";

const base = {
  balance: 100_000,
  hasVerifyingAttempt: false,
  reason: null,
  shippingProvider: null,
  trackingCode: null,
} as const;

const system: CustomOrderActor = { kind: "system" };
const admin: CustomOrderActor = { kind: "staff", role: "admin" };
const employee: CustomOrderActor = { kind: "staff", role: "employee" };

const noEffects = {
  allowed: true,
  closesAttempts: false,
  notifies: null,
} as const;

test("the system moves an awaiting-deposit order to deposit-paid", () => {
  assert.deepEqual(
    decideCustomOrderTransition({ ...base, actor: system, from: "awaiting-deposit", to: "deposit-paid" }),
    { ...noEffects, to: "deposit-paid" },
  );
});

test("the system can still move awaiting-deposit to deposit-paid while a payment attempt is verifying", () => {
  assert.deepEqual(
    decideCustomOrderTransition({
      ...base,
      actor: system,
      from: "awaiting-deposit",
      hasVerifyingAttempt: true,
      to: "deposit-paid",
    }),
    { ...noEffects, to: "deposit-paid" },
  );
});

test("staff cannot mark an awaiting-deposit order as deposit-paid", () => {
  for (const actor of [admin, employee]) {
    assert.deepEqual(
      decideCustomOrderTransition({ ...base, actor, from: "awaiting-deposit", to: "deposit-paid" }),
      { allowed: false, reason: "forbidden" },
    );
  }
});

test("the system expires an awaiting-deposit order and closes attempts", () => {
  assert.deepEqual(
    decideCustomOrderTransition({ ...base, actor: system, from: "awaiting-deposit", to: "expired" }),
    { allowed: true, closesAttempts: true, notifies: null, to: "expired" },
  );
});

test("the system cannot expire an awaiting-deposit order while a payment attempt is verifying", () => {
  assert.deepEqual(
    decideCustomOrderTransition({
      ...base,
      actor: system,
      from: "awaiting-deposit",
      hasVerifyingAttempt: true,
      to: "expired",
    }),
    { allowed: false, reason: "payment-in-progress" },
  );
});

test("staff cannot expire an awaiting-deposit order", () => {
  for (const actor of [admin, employee]) {
    assert.deepEqual(
      decideCustomOrderTransition({ ...base, actor, from: "awaiting-deposit", to: "expired" }),
      { allowed: false, reason: "forbidden" },
    );
  }
});

test("staff moves deposit-paid to design-review and design-review to in-production", () => {
  for (const actor of [admin, employee]) {
    assert.deepEqual(
      decideCustomOrderTransition({ ...base, actor, from: "deposit-paid", to: "design-review" }),
      { ...noEffects, to: "design-review" },
    );
    assert.deepEqual(
      decideCustomOrderTransition({ ...base, actor, from: "design-review", to: "in-production" }),
      { ...noEffects, to: "in-production" },
    );
  }
});

test("the system cannot move deposit-paid to design-review", () => {
  assert.deepEqual(
    decideCustomOrderTransition({ ...base, actor: system, from: "deposit-paid", to: "design-review" }),
    { allowed: false, reason: "forbidden" },
  );
});

test("staff moving in-production to awaiting-balance notifies balance-ready when balance > 0", () => {
  for (const actor of [admin, employee]) {
    assert.deepEqual(
      decideCustomOrderTransition({
        ...base,
        actor,
        balance: 50_000,
        from: "in-production",
        to: "awaiting-balance",
      }),
      { allowed: true, closesAttempts: false, notifies: "balance-ready", to: "awaiting-balance" },
    );
  }
});

test("in-production to awaiting-balance routes to ready-to-ship when balance <= 0", () => {
  for (const balance of [0, -10_000]) {
    assert.deepEqual(
      decideCustomOrderTransition({
        ...base,
        actor: employee,
        balance,
        from: "in-production",
        to: "awaiting-balance",
      }),
      { allowed: true, closesAttempts: false, notifies: null, to: "ready-to-ship" },
    );
  }
});

test("the system moves awaiting-balance to ready-to-ship", () => {
  assert.deepEqual(
    decideCustomOrderTransition({ ...base, actor: system, from: "awaiting-balance", to: "ready-to-ship" }),
    { ...noEffects, to: "ready-to-ship" },
  );
});

test("staff cannot move awaiting-balance directly to ready-to-ship", () => {
  for (const actor of [admin, employee]) {
    assert.deepEqual(
      decideCustomOrderTransition({ ...base, actor, from: "awaiting-balance", to: "ready-to-ship" }),
      { allowed: false, reason: "forbidden" },
    );
  }
});

test("shipped is refused from awaiting-balance", () => {
  assert.deepEqual(
    decideCustomOrderTransition({ ...base, actor: admin, from: "awaiting-balance", to: "shipped" }),
    { allowed: false, reason: "invalid-transition" },
  );
});

test("staff ships a ready-to-ship order with notifies: shipped", () => {
  for (const actor of [admin, employee]) {
    assert.deepEqual(
      decideCustomOrderTransition({
        ...base,
        actor,
        from: "ready-to-ship",
        shippingProvider: "pickup",
        to: "shipped",
      }),
      { allowed: true, closesAttempts: false, notifies: "shipped", to: "shipped" },
    );
  }
});

test("shipping by post, tipax, freight or other requires a non-blank tracking code", () => {
  for (const shippingProvider of ["post", "tipax", "freight", "other"] as const) {
    assert.deepEqual(
      decideCustomOrderTransition({
        ...base,
        actor: employee,
        from: "ready-to-ship",
        shippingProvider,
        to: "shipped",
        trackingCode: null,
      }),
      { allowed: false, reason: "tracking-required" },
    );
    assert.deepEqual(
      decideCustomOrderTransition({
        ...base,
        actor: employee,
        from: "ready-to-ship",
        shippingProvider,
        to: "shipped",
        trackingCode: "   ",
      }),
      { allowed: false, reason: "tracking-required" },
    );
    assert.deepEqual(
      decideCustomOrderTransition({
        ...base,
        actor: employee,
        from: "ready-to-ship",
        shippingProvider,
        to: "shipped",
        trackingCode: "TRK-12345",
      }),
      { allowed: true, closesAttempts: false, notifies: "shipped", to: "shipped" },
    );
  }
});

test("shipping by courier, pickup or null does not require a tracking code", () => {
  for (const shippingProvider of ["courier", "pickup", null] as const) {
    assert.equal(
      decideCustomOrderTransition({
        ...base,
        actor: employee,
        from: "ready-to-ship",
        shippingProvider,
        to: "shipped",
      }).allowed,
      true,
    );
  }
});

test("staff marks a shipped order as delivered", () => {
  for (const actor of [admin, employee]) {
    assert.deepEqual(
      decideCustomOrderTransition({ ...base, actor, from: "shipped", to: "delivered" }),
      { ...noEffects, to: "delivered" },
    );
  }
});

test("admin can cancel from any status before shipped when a reason is provided", () => {
  const preShippedStatuses: CustomOrderStatus[] = [
    "awaiting-deposit",
    "deposit-paid",
    "design-review",
    "in-production",
    "awaiting-balance",
    "ready-to-ship",
  ];

  for (const from of preShippedStatuses) {
    const closesAttempts = from === "awaiting-deposit" || from === "awaiting-balance";

    assert.deepEqual(
      decideCustomOrderTransition({
        ...base,
        actor: admin,
        from,
        reason: "درخواست مشتری",
        to: "cancelled",
      }),
      { allowed: true, closesAttempts, notifies: null, to: "cancelled" },
    );
  }
});

test("employee cannot cancel a custom order", () => {
  for (const from of ["awaiting-deposit", "deposit-paid", "design-review", "in-production", "awaiting-balance", "ready-to-ship"] as const) {
    assert.deepEqual(
      decideCustomOrderTransition({
        ...base,
        actor: employee,
        from,
        reason: "دلیل",
        to: "cancelled",
      }),
      { allowed: false, reason: "forbidden" },
    );
  }
});

test("the system cannot cancel a custom order", () => {
  assert.deepEqual(
    decideCustomOrderTransition({
      ...base,
      actor: system,
      from: "awaiting-deposit",
      reason: "دلیل",
      to: "cancelled",
    }),
    { allowed: false, reason: "forbidden" },
  );
});

test("admin cancel without a reason is refused with reason-required", () => {
  for (const reason of [null, "", "   "]) {
    assert.deepEqual(
      decideCustomOrderTransition({
        ...base,
        actor: admin,
        from: "deposit-paid",
        reason,
        to: "cancelled",
      }),
      { allowed: false, reason: "reason-required" },
    );
  }
});

test("cancel is refused while a payment attempt is verifying", () => {
  assert.deepEqual(
    decideCustomOrderTransition({
      ...base,
      actor: admin,
      from: "awaiting-deposit",
      hasVerifyingAttempt: true,
      reason: "لغو",
      to: "cancelled",
    }),
    { allowed: false, reason: "payment-in-progress" },
  );
});

test("admin cannot cancel from shipped, delivered, cancelled or expired", () => {
  for (const from of ["shipped", "delivered", "cancelled", "expired"] as const) {
    assert.deepEqual(
      decideCustomOrderTransition({
        ...base,
        actor: admin,
        from,
        reason: "لغو",
        to: "cancelled",
      }),
      { allowed: false, reason: "invalid-transition" },
    );
  }
});

test("terminal statuses accept no transitions", () => {
  const targets: CustomOrderTarget[] = [
    "deposit-paid",
    "design-review",
    "in-production",
    "awaiting-balance",
    "ready-to-ship",
    "shipped",
    "delivered",
    "cancelled",
    "expired",
  ];

  for (const from of ["delivered", "cancelled", "expired"] as const) {
    for (const to of targets) {
      assert.deepEqual(
        decideCustomOrderTransition({ ...base, actor: admin, from, reason: "دلیل", to }),
        { allowed: false, reason: "invalid-transition" },
      );
    }
  }
});

test("canAddAdjustment is true only for admin in deposit-paid, design-review or in-production", () => {
  for (const status of ["deposit-paid", "design-review", "in-production"] as const) {
    assert.equal(canAddAdjustment(status, admin), true);
    assert.equal(canAddAdjustment(status, employee), false);
    assert.equal(canAddAdjustment(status, system), false);
  }

  for (const status of [
    "awaiting-deposit",
    "awaiting-balance",
    "ready-to-ship",
    "shipped",
    "delivered",
    "cancelled",
    "expired",
  ] as const) {
    assert.equal(canAddAdjustment(status, admin), false);
    assert.equal(canAddAdjustment(status, employee), false);
    assert.equal(canAddAdjustment(status, system), false);
  }
});

test("staffCustomOrderActions lists allowed staff targets per status and role", () => {
  assert.deepEqual(staffCustomOrderActions("awaiting-deposit", "admin"), ["cancelled"]);
  assert.deepEqual(staffCustomOrderActions("awaiting-deposit", "employee"), []);

  assert.deepEqual(staffCustomOrderActions("deposit-paid", "admin"), ["design-review", "cancelled"]);
  assert.deepEqual(staffCustomOrderActions("deposit-paid", "employee"), ["design-review"]);

  assert.deepEqual(staffCustomOrderActions("design-review", "admin"), ["in-production", "cancelled"]);
  assert.deepEqual(staffCustomOrderActions("design-review", "employee"), ["in-production"]);

  assert.deepEqual(staffCustomOrderActions("in-production", "admin"), ["awaiting-balance", "cancelled"]);
  assert.deepEqual(staffCustomOrderActions("in-production", "employee"), ["awaiting-balance"]);

  assert.deepEqual(staffCustomOrderActions("awaiting-balance", "admin"), ["cancelled"]);
  assert.deepEqual(staffCustomOrderActions("awaiting-balance", "employee"), []);

  assert.deepEqual(staffCustomOrderActions("ready-to-ship", "admin"), ["shipped", "cancelled"]);
  assert.deepEqual(staffCustomOrderActions("ready-to-ship", "employee"), ["shipped"]);

  assert.deepEqual(staffCustomOrderActions("shipped", "admin"), ["delivered"]);
  assert.deepEqual(staffCustomOrderActions("shipped", "employee"), ["delivered"]);

  for (const status of ["delivered", "cancelled", "expired"] as const) {
    assert.deepEqual(staffCustomOrderActions(status, "admin"), []);
    assert.deepEqual(staffCustomOrderActions(status, "employee"), []);
  }
});
