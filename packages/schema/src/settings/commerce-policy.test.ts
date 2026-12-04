import assert from "node:assert/strict";
import test from "node:test";

import { storeSettingsEntity, trustBadgePairError } from "../content/store-settings.entity";
import { storeSettingsDefaults, storeSettingsTaxDefaults } from "../content/store-settings.entity";
import { commercePolicyDefaults, commercePolicyEntity } from "./commerce-policy.entity";

const returnsDefaults = {
  enabled: true,
  windowDays: 7,
  windowStartsAt: "delivered",
  conditionText: "کالا باید استفاده‌نشده و در بسته‌بندی اولیه باشد.",
  excludedCategories: [],
  excludeCustomMade: true,
  defectShippingPaidBy: "shop",
  changeOfMindShippingPaidBy: "customer",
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

test("returns group rejects a negative window", () => {
  assert.throws(() => commercePolicyEntity.fields.returns.schema.parse({ ...returnsDefaults, windowDays: -1, }));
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
  assert.doesNotThrow(() => commercePolicyEntity.fields.inventory.schema.parse({ lowStockThreshold: 5, hideOutOfStock: false, }));
});

test("inventory group rejects a low stock threshold above 100000", () => {
  assert.throws(() => commercePolicyEntity.fields.inventory.schema.parse({ lowStockThreshold: 100_001, }));
});

test("inventory group rejects a negative low stock threshold", () => {
  assert.throws(() => commercePolicyEntity.fields.inventory.schema.parse({ lowStockThreshold: -1, }));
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

test("store settings tax group accepts the defaults", () => {
  assert.doesNotThrow(() => storeSettingsEntity.fields.tax.schema.parse({ enabled: false, rateBasisPoints: 1000, pricesIncludeTax: true, }));
});

test("store settings tax group rejects a rate above 10000 basis points", () => {
  assert.throws(() => storeSettingsEntity.fields.tax.schema.parse({ rateBasisPoints: 10_001, }));
});

test("store settings trust group accepts Latin letters and digits and null", () => {
  const { trust, } = storeSettingsEntity.fields;

  assert.doesNotThrow(() => trust.schema.parse({ enamadId: "1234AbC", enamadCode: null, }));
});

test("store settings trust group rejects a code with a space", () => {
  assert.throws(() => storeSettingsEntity.fields.trust.schema.parse({ enamadId: "12 34", }));
});

test("store settings trust group rejects a code above 64 characters", () => {
  assert.throws(() => storeSettingsEntity.fields.trust.schema.parse({ samandehiCode: "a".repeat(65), }));
});

test("store settings trust group turns an empty code into null", () => {
  assert.deepEqual(storeSettingsEntity.fields.trust.schema.parse({ enamadId: "", }), { enamadId: null, });
});

test("store settings trust group turns a whitespace-only code into null", () => {
  assert.deepEqual(storeSettingsEntity.fields.trust.schema.parse({ samandehiId: "   ", }), { samandehiId: null, });
});

test("store settings trust group trims a code", () => {
  assert.deepEqual(storeSettingsEntity.fields.trust.schema.parse({ enamadCode: " abc123 ", }), { enamadCode: "abc123", });
});

test("trust badge pairs accept an id with its code", () => {
  assert.equal(trustBadgePairError({ enamadId: "abc", enamadCode: "def", samandehiId: "ghi", samandehiCode: "jkl", }), null);
});

test("trust badge pairs accept neither field of a pair", () => {
  assert.equal(trustBadgePairError({ enamadId: null, enamadCode: null, }), null);
  assert.equal(trustBadgePairError({}), null);
});

test("trust badge pairs reject an enamad id without its code and name the code", () => {
  assert.equal(
    trustBadgePairError({ enamadId: "abc", enamadCode: null, }),
    "کد اینماد را هم وارد کنید؛ شناسه و کد اینماد باید با هم پر شوند.",
  );
});

test("trust badge pairs reject an enamad code without its id and name the id", () => {
  assert.equal(
    trustBadgePairError({ enamadCode: "def", }),
    "شناسه اینماد را هم وارد کنید؛ شناسه و کد اینماد باید با هم پر شوند.",
  );
});

test("trust badge pairs reject a samandehi id without its code", () => {
  assert.equal(
    trustBadgePairError({ samandehiId: "abc", samandehiCode: "  ", }),
    "کد ساماندهی را هم وارد کنید؛ شناسه و کد ساماندهی باید با هم پر شوند.",
  );
});

test("trust badge pairs reject a samandehi code without its id", () => {
  assert.equal(
    trustBadgePairError({ samandehiId: "", samandehiCode: "def", }),
    "شناسه ساماندهی را هم وارد کنید؛ شناسه و کد ساماندهی باید با هم پر شوند.",
  );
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

test("shipped tax rate is 1000 basis points", () => {
  assert.equal(storeSettingsTaxDefaults.rateBasisPoints, 1000);
});

test("shipped payment timeout is 15 minutes", () => {
  assert.equal(storeSettingsDefaults.paymentTimeoutMinutes, 15);
});
