import assert from "node:assert/strict";
import test from "node:test";

import { calculateOrderAmounts, canCancelOrder } from "./order-policy";

test("calculates authoritative order amounts from snapshots", () => {
  assert.deepEqual(calculateOrderAmounts({
    discountAmount: 2_000,
    items: [
      { quantity: 2, unitPrice: 10_000 },
      { quantity: 1, unitPrice: 5_000 },
    ],
    shippingAmount: 3_000,
  }), {
    discountAmount: 2_000,
    finalAmount: 26_000,
    shippingAmount: 3_000,
    subtotal: 25_000,
  });
});

test("rejects a discount greater than subtotal plus shipping", () => {
  assert.throws(() => calculateOrderAmounts({
    discountAmount: 11,
    items: [{ quantity: 1, unitPrice: 10 }],
    shippingAmount: 0,
  }), /discount/i);
});

test("only unpaid and paid orders can be cancelled", () => {
  assert.equal(canCancelOrder("pending-payment"), true);
  assert.equal(canCancelOrder("paid"), true);
  assert.equal(canCancelOrder("shipped"), false);
  assert.equal(canCancelOrder("delivered"), false);
});
