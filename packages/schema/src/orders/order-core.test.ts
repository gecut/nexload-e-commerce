import assert from "node:assert/strict";
import test from "node:test";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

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

test("order tracking code is nullable latin text of 3 to 64 characters", () => {
  const schema = orderEntity.fields.trackingCode.schema;

  assert.deepEqual(orderBounds.trackingCode, { minLength: 3, maxLength: 64, pattern: /^[A-Za-z0-9-]+$/u });
  assert.equal(schema.safeParse(null).success, true);
  assert.equal(schema.safeParse("TPX-1234").success, true);
  assert.equal(schema.safeParse("ab").success, false);
  assert.equal(schema.safeParse("a".repeat(65)).success, false);
  assert.equal(schema.safeParse("کد۱۲۳").success, false);
});

test("order shipment times are nullable", () => {
  assert.equal(orderEntity.fields.shippedAt.schema.safeParse(null).success, true);
  assert.equal(orderEntity.fields.deliveredAt.schema.safeParse(null).success, true);
});

test("order tax amount is money and the tax snapshot is a nullable group", () => {
  assert.equal(orderEntity.fields.taxAmount.schema.safeParse(0).success, true);
  assert.equal(orderEntity.fields.taxAmount.schema.safeParse(-1).success, false);

  const taxAmount = payloadFields(orderEntity).all()
    .find((candidate) => "name" in candidate && candidate.name === "taxAmount");

  assert.equal(taxAmount && "defaultValue" in taxAmount ? taxAmount.defaultValue : undefined, 0);

  const snapshot = orderEntity.fields.taxSnapshot.schema;

  assert.equal(snapshot.safeParse(null).success, true);
  assert.equal(snapshot.safeParse({ pricesIncludeTax: true, rateBasisPoints: 1000 }).success, true);
  assert.equal(snapshot.safeParse({ pricesIncludeTax: true, rateBasisPoints: 10_001 }).success, false);
  assert.equal(snapshot.safeParse({ pricesIncludeTax: true, rateBasisPoints: 1.5 }).success, false);
});
