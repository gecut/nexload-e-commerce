import assert from "node:assert/strict";
import test from "node:test";

import { storeSettingsEntity, trustBadgePairError } from "../content/store-settings.entity";
import { commercePolicyEntity } from "./commerce-policy.entity";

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

test("cancellation group accepts the defaults and rejects an unknown stage", () => {
  const { cancellation, } = commercePolicyEntity.fields;

  assert.doesNotThrow(() => cancellation.schema.parse({ customerCancelUntil: "paid", reasonRequired: true, }));
  assert.throws(() => cancellation.schema.parse({ customerCancelUntil: "shipped", }));
});

test("shipping group accepts a null and a Toman threshold and rejects a negative one", () => {
  const { shipping, } = commercePolicyEntity.fields;

  assert.doesNotThrow(() => shipping.schema.parse({ freeShippingThreshold: null, }));
  assert.doesNotThrow(() => shipping.schema.parse({ freeShippingThreshold: 1_500_000, }));
  assert.throws(() => shipping.schema.parse({ freeShippingThreshold: -1, }));
});

test("reviews group accepts the defaults", () => {
  assert.doesNotThrow(() => commercePolicyEntity.fields.reviews.schema.parse({
    buyersOnly: true,
    storeReviewsEnabled: false,
    approvalRequired: true,
  }));
});

test("inventory group bounds the low stock threshold to 0..100000", () => {
  const { inventory, } = commercePolicyEntity.fields;

  assert.doesNotThrow(() => inventory.schema.parse({ lowStockThreshold: 5, hideOutOfStock: false, }));
  assert.throws(() => inventory.schema.parse({ lowStockThreshold: 100_001, }));
  assert.throws(() => inventory.schema.parse({ lowStockThreshold: -1, }));
});

test("cart group bounds the line quantity to 1..10000 and the lifetime to 1..365 days", () => {
  const { cart, } = commercePolicyEntity.fields;

  assert.doesNotThrow(() => cart.schema.parse({ maxQuantityPerLine: 1000, cartLifetimeDays: 30, }));
  assert.throws(() => cart.schema.parse({ maxQuantityPerLine: 0, }));
  assert.throws(() => cart.schema.parse({ maxQuantityPerLine: 10_001, }));
  assert.throws(() => cart.schema.parse({ cartLifetimeDays: 366, }));
});

test("store settings tax group rejects a rate above 10000 basis points", () => {
  const { tax, } = storeSettingsEntity.fields;

  assert.doesNotThrow(() => tax.schema.parse({ enabled: false, rateBasisPoints: 1000, pricesIncludeTax: true, }));
  assert.throws(() => tax.schema.parse({ rateBasisPoints: 10_001, }));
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
