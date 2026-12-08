import assert from "node:assert/strict";
import test from "node:test";

import { paymentResultOutcomes, paymentResultOutcomeSchema, paymentTargetSchema } from "./result.schema";

test("the payment result outcomes are the values the API redirect emits", () => {
  assert.deepEqual([...paymentResultOutcomes].sort(), ["cancelled", "error", "failed", "pending", "rejected", "succeeded"]);
});

for (const outcome of paymentResultOutcomes) {
  test(`the payment result outcome schema accepts ${outcome}`, () => {
    assert.equal(paymentResultOutcomeSchema.safeParse(outcome).success, true);
  });
}

for (const outcome of ["invalid", "", "SUCCEEDED", "<script>"]) {
  test(`the payment result outcome schema rejects ${JSON.stringify(outcome)}`, () => {
    assert.equal(paymentResultOutcomeSchema.safeParse(outcome).success, false);
  });
}

test("the payment target schema accepts an order paying in full and a custom order paying a deposit or a balance", () => {
  assert.equal(paymentTargetSchema.safeParse({ orderId: 7, purpose: "full", targetType: "order", }).success, true);
  assert.equal(paymentTargetSchema.safeParse({ customOrderId: 12, purpose: "deposit", targetType: "custom-order", }).success, true);
  assert.equal(paymentTargetSchema.safeParse({ customOrderId: 12, purpose: "balance", targetType: "custom-order", }).success, true);
});

test("the payment target schema rejects a purpose its target type does not allow", () => {
  assert.equal(paymentTargetSchema.safeParse({ orderId: 7, purpose: "deposit", targetType: "order", }).success, false);
  assert.equal(paymentTargetSchema.safeParse({ customOrderId: 12, purpose: "full", targetType: "custom-order", }).success, false);
  assert.equal(paymentTargetSchema.safeParse({ orderId: 7, purpose: "deposit", targetType: "custom-order", }).success, false);
});

