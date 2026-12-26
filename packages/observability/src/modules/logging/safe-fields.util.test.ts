import assert from "node:assert/strict";
import test from "node:test";

import { safeLogFields } from "./safe-fields.util";


test("safeLogFields keeps order event keys and drops PII keys", () => {
  const fields = safeLogFields({
    actorKind: "staff",
    email: "a@example.com",
    event: "order.lifecycle.transitioned",
    from: "pending",
    inactive: 1,
    orderId: 7,
    outOfStock: 0,
    phone: "09120000000",
    quantityReduced: 2,
    reason: "not-expirable",
    title: "Secret product",
    to: "cancelled",
    unpublished: 0,
  });

  assert.deepEqual(fields, {
    actorKind: "staff",
    event: "order.lifecycle.transitioned",
    from: "pending",
    inactive: 1,
    orderId: 7,
    outOfStock: 0,
    quantityReduced: 2,
    reason: "not-expirable",
    to: "cancelled",
    unpublished: 0,
  });
});

test("safeLogFields keeps a provider reference", () => {
  assert.deepEqual(
    safeLogFields({ event: "payment.reconciler.attempt_failed", providerReference: "4242" }),
    { event: "payment.reconciler.attempt_failed", providerReference: "4242" },
  );
});

test("safeLogFields keeps payment ids and job completion counts", () => {
  assert.deepEqual(
    safeLogFields({ attemptId: 3, completed: 2, event: "payment.verification.incident", paymentId: 9 }),
    { attemptId: 3, completed: 2, event: "payment.verification.incident", paymentId: 9 },
  );
});

test("safeLogFields keeps a refund id", () => {
  assert.deepEqual(
    safeLogFields({ event: "payment.refund.settled", orderId: 1, paymentId: 2, refundId: 3 }),
    { event: "payment.refund.settled", orderId: 1, paymentId: 2, refundId: 3 },
  );
});

test("safeLogFields keeps the id of a discount and drops its code", () => {
  assert.deepEqual(
    safeLogFields({ code: "welcome10", discountId: 4, event: "checkout.discount.refused", reason: "kind-missing" }),
    { discountId: 4, event: "checkout.discount.refused", reason: "kind-missing" },
  );
});

test("safeLogFields keeps whether a tracking code was corrected, and drops the code", () => {
  assert.deepEqual(
    safeLogFields({ correction: true, event: "order.tracking-code.set", orderId: 3, trackingCode: "1234" }),
    { correction: true, event: "order.tracking-code.set", orderId: 3 },
  );
});

test("safeLogFields keeps the id of an amount change", () => {
  assert.deepEqual(
    safeLogFields({ adjustmentId: 4, customOrderId: 2, event: "custom-order.adjustment.added" }),
    { adjustmentId: 4, customOrderId: 2, event: "custom-order.adjustment.added" },
  );
});
