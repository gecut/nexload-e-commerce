import assert from "node:assert/strict";
import test from "node:test";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { commercePolicyDefaults, commercePolicyEntity } from "./commerce-policy.entity";

const returnsDefaults = {
  enabled: true,
  windowDays: 7,
  windowStartsAt: "delivered",
  conditionText: "کالا باید استفاده‌نشده و در بسته‌بندی اولیه باشد.",
  excludedCategories: [],
  acceptedReasons: [
    "defect",
    "wrong-item",
    "size",
    "change-of-mind"
  ],
};

test("commercePolicyEntity is named CommercePolicy", () => {
  assert.equal(commercePolicyEntity.name, "CommercePolicy");
});

test("returns group accepts the default values", () => {
  assert.doesNotThrow(() => commercePolicyEntity.fields.returns.schema.parse(returnsDefaults));
});

test("returns group accepts an empty object", () => {
  assert.doesNotThrow(() => commercePolicyEntity.fields.returns.schema.parse({}));
});

test("returns group rejects a window above 60 days", () => {
  assert.throws(() => commercePolicyEntity.fields.returns.schema.parse({ ...returnsDefaults, windowDays: 61, }));
});

test("returns group rejects a window below one day", () => {
  assert.doesNotThrow(() => commercePolicyEntity.fields.returns.schema.parse({ ...returnsDefaults, windowDays: 1, }));
  for (const windowDays of [0, -1]) {
    assert.throws(() => commercePolicyEntity.fields.returns.schema.parse({ ...returnsDefaults, windowDays, }));
  }
});

test("returns group rejects an unknown window start", () => {
  assert.throws(() => commercePolicyEntity.fields.returns.schema.parse({ ...returnsDefaults, windowStartsAt: "paid", }));
});

test("returns group rejects a condition text above 1000 characters", () => {
  assert.throws(() => commercePolicyEntity.fields.returns.schema.parse({ ...returnsDefaults, conditionText: "a".repeat(1001), }));
});

test("cancellation group accepts the defaults", () => {
  assert.doesNotThrow(() => commercePolicyEntity.fields.cancellation.schema.parse({ customerCancelUntil: "paid", reasonRequired: true, }));
});

test("cancellation group rejects an unknown stage", () => {
  assert.throws(() => commercePolicyEntity.fields.cancellation.schema.parse({ customerCancelUntil: "shipped", }));
});

test("shipping group accepts a null threshold", () => {
  assert.doesNotThrow(() => commercePolicyEntity.fields.shipping.schema.parse({ freeShippingThreshold: null, }));
});

test("shipping group accepts a Toman threshold", () => {
  assert.doesNotThrow(() => commercePolicyEntity.fields.shipping.schema.parse({ freeShippingThreshold: 1_500_000, }));
});

test("shipping group rejects a negative threshold", () => {
  assert.throws(() => commercePolicyEntity.fields.shipping.schema.parse({ freeShippingThreshold: -1, }));
});

test("reviews group accepts the defaults", () => {
  assert.doesNotThrow(() => commercePolicyEntity.fields.reviews.schema.parse({
    buyersOnly: true,
    storeReviewsEnabled: false,
    approvalRequired: true,
  }));
});

test("inventory group accepts the defaults", () => {
  assert.doesNotThrow(() => commercePolicyEntity.fields.inventory.schema.parse({ lowStockThreshold: 5, }));
});

test("inventory group rejects a low stock threshold above 100000", () => {
  assert.throws(() => commercePolicyEntity.fields.inventory.schema.parse({ lowStockThreshold: 100_001, }));
});

test("inventory group rejects a negative low stock threshold", () => {
  assert.throws(() => commercePolicyEntity.fields.inventory.schema.parse({ lowStockThreshold: -1, }));
});

test("the low stock limit says in the panel what it does and what it leaves alone", () => {
  const inventory = payloadFields(commercePolicyEntity).field("inventory");
  const limit = "fields" in inventory
    ? inventory.fields.find((field) => "name" in field && field.name === "lowStockThreshold")
    : undefined;

  assert.ok(limit?.type === "number");
  assert.equal(limit.label, "از چه تعدادی «رو به پایان» است؟");
  assert.equal(
    limit.admin?.description,
    "مدلی که موجودی آن به این عدد یا کمتر برسد، در «شروع کار» دیده می‌شود. اگر پیامک آن در «تنظیمات پیامک» روشن باشد، برای مدیر هم پیامک می‌رود. این عدد چیزی را در سایت عوض نمی‌کند.",
  );
});

test("cart group accepts the defaults", () => {
  assert.doesNotThrow(() => commercePolicyEntity.fields.cart.schema.parse({ maxQuantityPerLine: 1000, cartLifetimeDays: 30, }));
});

test("cart group rejects a line quantity of 0", () => {
  assert.throws(() => commercePolicyEntity.fields.cart.schema.parse({ maxQuantityPerLine: 0, }));
});

test("cart group rejects a line quantity above 10000", () => {
  assert.throws(() => commercePolicyEntity.fields.cart.schema.parse({ maxQuantityPerLine: 10_001, }));
});

test("cart group rejects a lifetime above 365 days", () => {
  assert.throws(() => commercePolicyEntity.fields.cart.schema.parse({ cartLifetimeDays: 366, }));
});

test("shipped return window is 7 days", () => {
  assert.equal(commercePolicyDefaults.returns.windowDays, 7);
});

test("shipped return window starts at delivery", () => {
  assert.equal(commercePolicyDefaults.returns.windowStartsAt, "delivered");
});

test("shipped accepted return reasons are all four reasons", () => {
  assert.deepEqual(commercePolicyDefaults.returns.acceptedReasons, [
    "defect",
    "wrong-item",
    "size",
    "change-of-mind"
  ]);
});

test("shipped customer cancellation runs until paid", () => {
  assert.equal(commercePolicyDefaults.cancellation.customerCancelUntil, "paid");
});

test("shipped free shipping threshold is null", () => {
  assert.equal(commercePolicyDefaults.shipping.freeShippingThreshold, null);
});

test("shipped low stock threshold is 5", () => {
  assert.equal(commercePolicyDefaults.inventory.lowStockThreshold, 5);
});

test("shipped line quantity limit is 1000", () => {
  assert.equal(commercePolicyDefaults.cart.maxQuantityPerLine, 1000);
});

test("shipped cart lifetime is 30 days", () => {
  assert.equal(commercePolicyDefaults.cart.cartLifetimeDays, 30);
});
