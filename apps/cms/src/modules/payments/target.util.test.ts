import assert from "node:assert/strict";
import test from "node:test";

import { paymentTargetOf } from "./target.util";

test("paymentTargetOf accepts an order payment of purpose full", () => {
  assert.deepEqual(
    paymentTargetOf({ customOrder: null, order: 7, purpose: "full", targetType: "order" }),
    { orderId: 7, purpose: "full", targetType: "order" },
  );
});

test("paymentTargetOf reads the id of a populated order", () => {
  assert.deepEqual(
    paymentTargetOf({ customOrder: null, order: { id: 7 }, purpose: "full", targetType: "order" }),
    { orderId: 7, purpose: "full", targetType: "order" },
  );
});

test("paymentTargetOf accepts a custom-order payment of purpose deposit", () => {
  assert.deepEqual(
    paymentTargetOf({ customOrder: 11, order: null, purpose: "deposit", targetType: "custom-order" }),
    { customOrderId: 11, purpose: "deposit", targetType: "custom-order" },
  );
});

test("paymentTargetOf accepts a custom-order payment of purpose balance", () => {
  assert.deepEqual(
    paymentTargetOf({ customOrder: { id: 11 }, order: null, purpose: "balance", targetType: "custom-order" }),
    { customOrderId: 11, purpose: "balance", targetType: "custom-order" },
  );
});

test("paymentTargetOf rejects an order payment of purpose deposit", () => {
  assert.throws(() => paymentTargetOf({ customOrder: null, order: 7, purpose: "deposit", targetType: "order" }));
});

test("paymentTargetOf rejects a custom-order payment of purpose full", () => {
  assert.throws(() => paymentTargetOf({ customOrder: 11, order: null, purpose: "full", targetType: "custom-order" }));
});

test("paymentTargetOf rejects a custom-order payment that also names an order", () => {
  assert.throws(() => paymentTargetOf({ customOrder: 11, order: 7, purpose: "deposit", targetType: "custom-order" }));
});

test("paymentTargetOf rejects an order payment that also names a custom order", () => {
  assert.throws(() => paymentTargetOf({ customOrder: 11, order: 7, purpose: "full", targetType: "order" }));
});

test("paymentTargetOf rejects an order payment with no order", () => {
  assert.throws(() => paymentTargetOf({ customOrder: null, order: null, purpose: "full", targetType: "order" }));
});

test("paymentTargetOf rejects a custom-order payment with no custom order", () => {
  assert.throws(() => paymentTargetOf({ customOrder: undefined, order: undefined, purpose: "deposit", targetType: "custom-order" }));
});

test("paymentTargetOf rejects an unknown target type", () => {
  assert.throws(() => paymentTargetOf({ customOrder: null, order: 7, purpose: "full", targetType: "cart" }));
});
