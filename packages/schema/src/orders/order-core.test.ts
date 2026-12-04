import assert from "node:assert/strict";
import test from "node:test";

import { cartStatuses } from "../carts/cart.entity";
import { paymentAttemptEntity } from "../payments/payment-attempt.entity";
import { orderBounds, orderEntity, orderStatuses } from "./order.entity";

test("attempt status accepts cancelled", () => {
  assert.equal(paymentAttemptEntity.fields.status.schema.safeParse("cancelled").success, true);
});

test("attempt status keeps the five existing values", () => {
  for (const status of ["created", "redirected", "verified", "failed", "expired"]) {
    assert.equal(paymentAttemptEntity.fields.status.schema.safeParse(status).success, true);
  }
});

test("order cancelledAt is nullable", () => {
  assert.equal(orderEntity.fields.cancelledAt.schema.safeParse(null).success, true);
});

test("order cancellationReason is nullable text up to 500 characters", () => {
  const schema = orderEntity.fields.cancellationReason.schema;

  assert.equal(schema.safeParse(null).success, true);
  assert.equal(schema.safeParse("a".repeat(500)).success, true);
  assert.equal(schema.safeParse("a".repeat(501)).success, false);
});

test("order sourceCart is nullable", () => {
  assert.equal(orderEntity.fields.sourceCart.schema.safeParse(null).success, true);
});

test("order status values come from the exported tuple", () => {
  assert.deepEqual(orderStatuses, ["pending-payment", "paid", "processing", "shipped", "delivered", "cancelled", "expired"]);
  for (const status of orderStatuses) {
    assert.equal(orderEntity.fields.status.schema.safeParse(status).success, true);
  }
});

test("order cancellationReason bound is 500 characters", () => {
  assert.equal(orderBounds.cancellationReason.maxLength, 500);
});

test("cart status values come from the exported tuple", () => {
  assert.deepEqual(cartStatuses, ["active", "converted", "abandoned"]);
});
