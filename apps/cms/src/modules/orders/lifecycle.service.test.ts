import assert from "node:assert/strict";
import test from "node:test";

import { customerActions, decideTransition, type LifecycleActor, staffActions, trackingCodeWrite, type TransitionTarget } from "./lifecycle.service";

const base = {
  hasVerifyingAttempt: false,
  shippingProvider: null,
  trackingCode: null,
} as const;

const customer = { cancelUntil: "paid", kind: "customer" } as const;
const system = { kind: "system" } as const;
const admin = { kind: "staff", role: "admin" } as const;
const employee = { kind: "staff", role: "employee" } as const;

const noEffects = { allowed: true, closesAttempts: false, opensRefund: false, releasesStock: false };

test("the system moves a pending-payment order to paid", () => {
  assert.deepEqual(decideTransition({ ...base, actor: system, from: "pending-payment", to: "paid" }), noEffects);
});

test("a customer cannot mark an order as paid", () => {
  assert.deepEqual(decideTransition({ ...base, actor: customer, from: "pending-payment", to: "paid" }), {
    allowed: false,
    reason: "forbidden",
  });
});

test("a customer cancels a pending-payment order, closing attempts and releasing stock", () => {
  assert.deepEqual(decideTransition({ ...base, actor: customer, from: "pending-payment", to: "cancelled" }), {
    allowed: true,
    closesAttempts: true,
    opensRefund: false,
    releasesStock: true,
  });
});

test("an employee cancels a pending-payment order, closing attempts and releasing stock", () => {
  assert.deepEqual(decideTransition({ ...base, actor: employee, from: "pending-payment", to: "cancelled" }), {
    allowed: true,
    closesAttempts: true,
    opensRefund: false,
    releasesStock: true,
  });
});

test("an admin cancels a pending-payment order, closing attempts and releasing stock", () => {
  assert.deepEqual(decideTransition({ ...base, actor: admin, from: "pending-payment", to: "cancelled" }), {
    allowed: true,
    closesAttempts: true,
    opensRefund: false,
    releasesStock: true,
  });
});

test("the system expires a pending-payment order, closing attempts and releasing stock", () => {
  assert.deepEqual(decideTransition({ ...base, actor: system, from: "pending-payment", to: "expired" }), {
    allowed: true,
    closesAttempts: true,
    opensRefund: false,
    releasesStock: true,
  });
});

test("a customer cannot expire an order", () => {
  assert.deepEqual(decideTransition({ ...base, actor: customer, from: "pending-payment", to: "expired" }), {
    allowed: false,
    reason: "forbidden",
  });
});

test("an employee moves a paid order to processing", () => {
  assert.deepEqual(decideTransition({ ...base, actor: employee, from: "paid", to: "processing" }), noEffects);
});

test("an admin moves a paid order to processing", () => {
  assert.deepEqual(decideTransition({ ...base, actor: admin, from: "paid", to: "processing" }), noEffects);
});

test("a customer cannot move a paid order to processing", () => {
  assert.deepEqual(decideTransition({ ...base, actor: customer, from: "paid", to: "processing" }), {
    allowed: false,
    reason: "forbidden",
  });
});

test("a customer cancels a paid order when the policy allows it", () => {
  assert.deepEqual(decideTransition({ ...base, actor: customer, from: "paid", to: "cancelled" }), {
    allowed: true,
    closesAttempts: false,
    opensRefund: true,
    releasesStock: true,
  });
});

test("a customer cannot cancel a paid order when the policy stops at pending-payment", () => {
  assert.deepEqual(
    decideTransition({
      ...base,
      actor: { cancelUntil: "pending-payment", kind: "customer" },
      from: "paid",
      to: "cancelled",
    }),
    { allowed: false, reason: "policy" },
  );
});

test("a customer actor carries its cancellation deadline; staff and system actors carry none", () => {
  // @ts-expect-error a customer actor without a deadline does not compile
  const deadlineless: LifecycleActor = { kind: "customer" };
  // @ts-expect-error a staff actor carries no customer deadline
  const staffWithDeadline: LifecycleActor = { cancelUntil: "paid", kind: "staff", role: "admin" };

  assert.deepEqual([deadlineless.kind, staffWithDeadline.kind], ["customer", "staff"]);
});

test("an employee cannot cancel a paid order", () => {
  assert.deepEqual(decideTransition({ ...base, actor: employee, from: "paid", to: "cancelled" }), {
    allowed: false,
    reason: "forbidden",
  });
});

test("an admin cancel of a paid order opens a refund and releases stock", () => {
  assert.deepEqual(decideTransition({ ...base, actor: admin, from: "paid", to: "cancelled" }), {
    allowed: true,
    closesAttempts: false,
    opensRefund: true,
    releasesStock: true,
  });
});

test("an employee ships a processing order", () => {
  assert.deepEqual(decideTransition({ ...base, actor: employee, from: "processing", to: "shipped" }), noEffects);
});

test("an admin ships a processing order", () => {
  assert.deepEqual(decideTransition({ ...base, actor: admin, from: "processing", to: "shipped" }), noEffects);
});

test("a customer cannot ship an order", () => {
  assert.deepEqual(decideTransition({ ...base, actor: customer, from: "processing", to: "shipped" }), {
    allowed: false,
    reason: "forbidden",
  });
});

test("shipping by post needs a tracking code, pickup does not", () => {
  const ship = { ...base, actor: employee, from: "processing", to: "shipped" } as const;
  assert.deepEqual(decideTransition({ ...ship, shippingProvider: "post" }), {
    allowed: false,
    reason: "tracking-required",
  });
  assert.equal(decideTransition({ ...ship, shippingProvider: "post", trackingCode: "123" }).allowed, true);
  assert.equal(decideTransition({ ...ship, shippingProvider: "pickup" }).allowed, true);
  assert.equal(decideTransition({ ...ship, shippingProvider: null }).allowed, true);
});

test("shipping by courier does not need a tracking code", () => {
  assert.equal(
    decideTransition({ ...base, actor: employee, from: "processing", to: "shipped", shippingProvider: "courier" })
      .allowed,
    true,
  );
});

test("a blank tracking code counts as empty", () => {
  assert.deepEqual(
    decideTransition({
      ...base,
      actor: employee,
      from: "processing",
      to: "shipped",
      shippingProvider: "post",
      trackingCode: "  ",
    }),
    { allowed: false, reason: "tracking-required" },
  );
});

test("an admin cancels a processing order, opening a refund and releasing stock", () => {
  assert.deepEqual(decideTransition({ ...base, actor: admin, from: "processing", to: "cancelled" }), {
    allowed: true,
    closesAttempts: false,
    opensRefund: true,
    releasesStock: true,
  });
});

test("an employee cannot cancel a processing order", () => {
  assert.deepEqual(decideTransition({ ...base, actor: employee, from: "processing", to: "cancelled" }), {
    allowed: false,
    reason: "forbidden",
  });
});

test("a customer cannot cancel after preparation started", () => {
  assert.deepEqual(decideTransition({ ...base, actor: customer, from: "processing", to: "cancelled" }), {
    allowed: false,
    reason: "forbidden",
  });
});

test("an employee marks a shipped order as delivered", () => {
  assert.deepEqual(decideTransition({ ...base, actor: employee, from: "shipped", to: "delivered" }), noEffects);
});

test("an admin marks a shipped order as delivered", () => {
  assert.deepEqual(decideTransition({ ...base, actor: admin, from: "shipped", to: "delivered" }), noEffects);
});

test("a customer cannot mark an order as delivered", () => {
  assert.deepEqual(decideTransition({ ...base, actor: customer, from: "shipped", to: "delivered" }), {
    allowed: false,
    reason: "forbidden",
  });
});

test("an order under verification cannot be cancelled or expired", () => {
  for (const [actor, to] of [
    [customer, "cancelled"],
    [{ kind: "system" }, "expired"],
  ] as const) {
    assert.deepEqual(decideTransition({ ...base, hasVerifyingAttempt: true, actor, from: "pending-payment", to }), {
      allowed: false,
      reason: "payment-in-progress",
    });
  }
});

test("an order under verification can still become paid", () => {
  assert.deepEqual(
    decideTransition({ ...base, hasVerifyingAttempt: true, actor: system, from: "pending-payment", to: "paid" }),
    noEffects,
  );
});

test("an actor outside the table gets forbidden before payment-in-progress", () => {
  assert.deepEqual(
    decideTransition({ ...base, hasVerifyingAttempt: true, actor: employee, from: "paid", to: "cancelled" }),
    { allowed: false, reason: "forbidden" },
  );
});

test("delivered, cancelled and expired orders accept no transition", () => {
  const targets: TransitionTarget[] = ["paid", "processing", "shipped", "delivered", "cancelled", "expired"];

  for (const from of ["delivered", "cancelled", "expired"] as const) {
    for (const to of targets) {
      assert.deepEqual(decideTransition({ ...base, actor: admin, from, to }), {
        allowed: false,
        reason: "invalid-transition",
      });
    }
  }
});

test("a pair outside the table is an invalid transition", () => {
  assert.deepEqual(decideTransition({ ...base, actor: admin, from: "pending-payment", to: "shipped" }), {
    allowed: false,
    reason: "invalid-transition",
  });
  assert.deepEqual(decideTransition({ ...base, actor: admin, from: "shipped", to: "cancelled" }), {
    allowed: false,
    reason: "invalid-transition",
  });
});

test("customer actions follow the policy", () => {
  assert.deepEqual(
    customerActions({ status: "pending-payment", customerCancelUntil: "paid", hasVerifyingAttempt: false, needsRefundDestination: false, takesReturns: false }),
    ["pay", "cancel"],
  );
  assert.deepEqual(
    customerActions({ status: "pending-payment", customerCancelUntil: "paid", hasVerifyingAttempt: true, needsRefundDestination: false, takesReturns: false }),
    [],
  );
  assert.deepEqual(customerActions({ status: "paid", customerCancelUntil: "paid", hasVerifyingAttempt: false, needsRefundDestination: false, takesReturns: false }), [
    "cancel",
  ]);
  assert.deepEqual(
    customerActions({ status: "paid", customerCancelUntil: "pending-payment", hasVerifyingAttempt: false, needsRefundDestination: false, takesReturns: false }),
    [],
  );
  assert.deepEqual(customerActions({ status: "processing", customerCancelUntil: "paid", hasVerifyingAttempt: false, needsRefundDestination: false, takesReturns: false }), []);
});

test("a pending refund without a destination asks the customer for one, whatever the order status", () => {
  assert.deepEqual(
    customerActions({ status: "cancelled", customerCancelUntil: "paid", hasVerifyingAttempt: false, needsRefundDestination: true, takesReturns: false }),
    ["submit-refund-destination"],
  );
  assert.deepEqual(
    customerActions({ status: "paid", customerCancelUntil: "paid", hasVerifyingAttempt: false, needsRefundDestination: true, takesReturns: false }),
    ["cancel", "submit-refund-destination"],
  );
  assert.deepEqual(
    customerActions({ status: "pending-payment", customerCancelUntil: "paid", hasVerifyingAttempt: true, needsRefundDestination: true, takesReturns: false }),
    ["submit-refund-destination"],
  );
});

test("an order that takes a return offers the request beside its other actions", () => {
  const input = { customerCancelUntil: "paid", hasVerifyingAttempt: false, needsRefundDestination: false, takesReturns: true, } as const;

  assert.deepEqual(customerActions({ ...input, status: "delivered", }), ["request-return"]);
  assert.deepEqual(
    customerActions({ ...input, needsRefundDestination: true, status: "delivered", }),
    ["request-return", "submit-refund-destination"],
  );
});

const staffBase = { hasVerifyingAttempt: false, shippingProvider: null } as const;

test("staffActions: an employee on a paid order can only start processing", () => {
  assert.deepEqual(staffActions({ ...staffBase, role: "employee", status: "paid" }), {
    actions: ["processing"],
    trackingRequired: false,
  });
});

test("staffActions: an admin on a paid order can start processing or cancel", () => {
  assert.deepEqual(staffActions({ ...staffBase, role: "admin", status: "paid" }).actions, ["processing", "cancel"]);
});

test("staffActions: shipping a processing post order needs a tracking code", () => {
  assert.deepEqual(staffActions({ ...staffBase, role: "employee", shippingProvider: "post", status: "processing" }), {
    actions: ["shipped"],
    trackingRequired: true,
  });
});

test("staffActions: shipping a processing pickup order needs no tracking code", () => {
  assert.deepEqual(staffActions({ ...staffBase, role: "employee", shippingProvider: "pickup", status: "processing" }), {
    actions: ["shipped"],
    trackingRequired: false,
  });
});

test("staffActions: an admin on a processing order can ship or cancel", () => {
  assert.deepEqual(staffActions({ ...staffBase, role: "admin", status: "processing" }).actions, ["shipped", "cancel"]);
});

test("staffActions: a shipped order can be delivered or get a corrected tracking code", () => {
  for (const role of ["admin", "employee"] as const) {
    assert.deepEqual(staffActions({ ...staffBase, role, status: "shipped" }).actions, ["delivered", "set-tracking-code"]);
  }
});

test("staffActions: a delivered order has no staff action", () => {
  for (const role of ["admin", "employee"] as const) {
    assert.deepEqual(staffActions({ ...staffBase, role, status: "delivered" }), { actions: [], trackingRequired: false });
  }
});

test("staffActions: both roles can cancel a pending-payment order", () => {
  for (const role of ["admin", "employee"] as const) {
    assert.deepEqual(staffActions({ ...staffBase, role, status: "pending-payment" }).actions, ["cancel"]);
  }
});

test("staffActions: a verifying payment attempt removes cancel", () => {
  assert.deepEqual(staffActions({ ...staffBase, hasVerifyingAttempt: true, role: "admin", status: "paid" }).actions, ["processing"]);
  assert.deepEqual(staffActions({ ...staffBase, hasVerifyingAttempt: true, role: "employee", status: "pending-payment" }).actions, []);
});

test("trackingCodeWrite: the first code goes with a processing order, a correction with a shipped one", () => {
  assert.deepEqual(trackingCodeWrite("processing"), { correction: false });
  assert.deepEqual(trackingCodeWrite("shipped"), { correction: true });

  for (const status of ["pending-payment", "paid", "delivered", "cancelled", "expired"] as const) {
    assert.equal(trackingCodeWrite(status), null, status);
  }
});
