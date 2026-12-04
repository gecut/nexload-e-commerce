import assert from "node:assert/strict";
import test from "node:test";

import { parseCommercePolicy } from "./commerce-policy";
import { parseStoreSettings } from "./store-settings";

test("an empty policy document yields the shipped defaults", () => {
  const policy = parseCommercePolicy({},);
  assert.equal(policy.returns.windowDays, 7,);
  assert.equal(policy.returns.windowStartsAt, "delivered",);
  assert.deepEqual(policy.returns.acceptedReasons, [
    "defect",
    "wrong-item",
    "size",
    "change-of-mind",
  ],);
  assert.equal(policy.cancellation.customerCancelUntil, "paid",);
  assert.equal(policy.shipping.freeShippingThreshold, null,);
  assert.equal(policy.reviews.buyersOnly, true,);
  assert.equal(policy.inventory.lowStockThreshold, 5,);
  assert.equal(policy.cart.maxQuantityPerLine, 1000,);
},);

test("populated category relations are reduced to ids", () => {
  assert.deepEqual(
    parseCommercePolicy({ returns: { excludedCategories: [3, { id: 9 },], }, },).returns.excludedCategoryIds,
    [3, 9,],
  );
},);

test("store settings keep the payment deadline between 5 and 120 minutes, default 15 (POL-4)", () => {
  assert.equal(parseStoreSettings({ storeName: "x", },).paymentTimeoutMinutes, 15,);
  assert.equal(parseStoreSettings({ storeName: "x", paymentTimeoutMinutes: 3, },).paymentTimeoutMinutes, 5,);
  assert.equal(parseStoreSettings({ storeName: "x", paymentTimeoutMinutes: 500, },).paymentTimeoutMinutes, 120,);
},);

test("tax is off by default at 1000 basis points, prices include tax", () => {
  assert.deepEqual(parseStoreSettings({ storeName: "x", },).tax, {
    enabled: false,
    rateBasisPoints: 1000,
    pricesIncludeTax: true,
  },);
},);

test("a complete trust badge pair is read as stored", () => {
  assert.deepEqual(
    parseStoreSettings({ trust: { enamadId: "abc1", enamadCode: "def2", samandehiId: "x9", samandehiCode: "y8", }, },).trust,
    { enamadId: "abc1", enamadCode: "def2", samandehiId: "x9", samandehiCode: "y8", },
  );
},);

test("a trust badge id without its code reads as null for both fields of the pair", () => {
  assert.deepEqual(
    parseStoreSettings({ trust: { enamadId: "abc1", enamadCode: null, samandehiId: "x9", samandehiCode: "y8", }, },).trust,
    { enamadId: null, enamadCode: null, samandehiId: "x9", samandehiCode: "y8", },
  );
},);

test("a trust badge code that breaks the pattern reads as null for both fields of the pair", () => {
  assert.deepEqual(
    parseStoreSettings({ trust: { enamadId: "abc1", enamadCode: "\"><script>", samandehiId: "x9", samandehiCode: "y8", }, },).trust,
    { enamadId: null, enamadCode: null, samandehiId: "x9", samandehiCode: "y8", },
  );
},);

test("a trust badge value above 64 characters reads as null for both fields of the pair", () => {
  assert.deepEqual(
    parseStoreSettings({ trust: { enamadId: "abc1", enamadCode: "d2", samandehiId: "a".repeat(65), samandehiCode: "y8", }, },).trust,
    { enamadId: "abc1", enamadCode: "d2", samandehiId: null, samandehiCode: null, },
  );
},);
