import assert from "node:assert/strict";
import test from "node:test";

import {
  storeSettingsDefaults,
  storeSettingsEntity,
  storeSettingsTaxDefaults,
  trustBadgePairError
} from "./store-settings.entity";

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

test("shipped tax rate is 1000 basis points", () => {
  assert.equal(storeSettingsTaxDefaults.rateBasisPoints, 1000);
});

test("shipped payment timeout is 15 minutes", () => {
  assert.equal(storeSettingsDefaults.paymentTimeoutMinutes, 15);
});

test("store settings product page group accepts notes and trims text", () => {
  assert.deepEqual(
    storeSettingsEntity.fields.productPage.schema.parse({ purchaseNotes: "ارسال به سراسر کشور", careGuide: "  ", }),
    { purchaseNotes: "ارسال به سراسر کشور", careGuide: "", },
  );
});

test("store settings product page group rejects purchase notes above 400 characters", () => {
  assert.throws(() => storeSettingsEntity.fields.productPage.schema.parse({ purchaseNotes: "a".repeat(401), }));
});
