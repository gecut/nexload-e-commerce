import assert from "node:assert/strict";
import test from "node:test";

import { paymentTargetOf } from "./target.util";

test("paymentTargetOf accepts an order payment of purpose full", () => {
  assert.deepEqual(
    paymentTargetOf({ order: 7, purpose: "full", targetType: "order" }),
    { orderId: 7, purpose: "full", targetType: "order" },
  );
});

test("paymentTargetOf reads the id of a populated order", () => {
  assert.deepEqual(
    paymentTargetOf({ order: { id: 7 }, purpose: "full", targetType: "order" }),
    { orderId: 7, purpose: "full", targetType: "order" },
  );
});

test("paymentTargetOf rejects an order payment of purpose deposit", () => {
  assert.throws(() => paymentTargetOf({ order: 7, purpose: "deposit", targetType: "order" }));
});

test("paymentTargetOf rejects an order payment with no order", () => {
  assert.throws(() => paymentTargetOf({ order: null, purpose: "full", targetType: "order" }));
});

test("paymentTargetOf rejects an unknown target type", () => {
  assert.throws(() => paymentTargetOf({ order: 7, purpose: "full", targetType: "cart" }));
});
