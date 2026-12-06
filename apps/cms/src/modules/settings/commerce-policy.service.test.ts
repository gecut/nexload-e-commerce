import assert from "node:assert/strict";
import test from "node:test";

import { parseCommercePolicy } from "./commerce-policy.service";
import { parseStoreSettings } from "./store-settings.service";

test("an empty policy document reads a 7 day return window", () => {
  assert.equal(parseCommercePolicy({},).returns.windowDays, 7,);
},);

test("an empty policy document starts the return window at delivery", () => {
  assert.equal(parseCommercePolicy({},).returns.windowStartsAt, "delivered",);
},);

test("an empty policy document accepts all four return reasons", () => {
  assert.deepEqual(parseCommercePolicy({},).returns.acceptedReasons, [
    "defect",
    "wrong-item",
    "size",
    "change-of-mind",
  ],);
},);

test("an empty policy document lets the customer cancel until paid", () => {
  assert.equal(parseCommercePolicy({},).cancellation.customerCancelUntil, "paid",);
},);

test("an empty policy document has no free shipping threshold", () => {
  assert.equal(parseCommercePolicy({},).shipping.freeShippingThreshold, null,);
},);

test("an empty policy document reads a low stock threshold of 5", () => {
  assert.equal(parseCommercePolicy({},).inventory.lowStockThreshold, 5,);
},);

test("an empty policy document reads a line quantity limit of 1000", () => {
  assert.equal(parseCommercePolicy({},).cart.maxQuantityPerLine, 1000,);
},);

test("a null policy group reads the full defaults of that group", () => {
  const policy = parseCommercePolicy({ returns: null, },);

  assert.equal(policy.returns.windowDays, 7,);
  assert.equal(policy.returns.enabled, true,);
},);

test("an unknown enum value reads as the default", () => {
  assert.equal(parseCommercePolicy({ returns: { windowStartsAt: "paid", }, },).returns.windowStartsAt, "delivered",);
},);

test("a return window above the maximum is clamped to 60 days", () => {
  assert.equal(parseCommercePolicy({ returns: { windowDays: 999, }, },).returns.windowDays, 60,);
},);

test("a return window below the minimum is clamped to 0 days", () => {
  assert.equal(parseCommercePolicy({ returns: { windowDays: -5, }, },).returns.windowDays, 0,);
},);

test("a non-numeric return window reads as the default", () => {
  assert.equal(parseCommercePolicy({ returns: { windowDays: "ten", }, },).returns.windowDays, 7,);
},);

test("accepted reasons drop an unknown member", () => {
  assert.deepEqual(
    parseCommercePolicy({ returns: { acceptedReasons: ["defect", "gift",], }, },).returns.acceptedReasons,
    ["defect",],
  );
},);

test("accepted reasons drop a repeated member", () => {
  assert.deepEqual(
    parseCommercePolicy({ returns: { acceptedReasons: ["size", "size",], }, },).returns.acceptedReasons,
    ["size",],
  );
},);

test("accepted reasons that are not a list read as all four reasons", () => {
  assert.deepEqual(parseCommercePolicy({ returns: { acceptedReasons: "defect", }, },).returns.acceptedReasons, [
    "defect",
    "wrong-item",
    "size",
    "change-of-mind",
  ],);
},);

test("populated category relations are reduced to ids", () => {
  assert.deepEqual(
    parseCommercePolicy({ returns: { excludedCategories: [3, { id: 9 },], }, },).returns.excludedCategoryIds,
    [3, 9,],
  );
},);

test("a category relation with a bad id is dropped", () => {
  assert.deepEqual(
    parseCommercePolicy({ returns: { excludedCategories: [3, { id: "x", }, -1, null, { id: 9, name: "hats", },], }, },).returns.excludedCategoryIds,
    [3, 9,],
  );
},);

test("store settings read a payment deadline of 15 minutes by default (POL-4)", () => {
  assert.equal(parseStoreSettings({ storeName: "x", },).paymentTimeoutMinutes, 15,);
},);

test("store settings raise a payment deadline below 5 minutes to 5", () => {
  assert.equal(parseStoreSettings({ storeName: "x", paymentTimeoutMinutes: 3, },).paymentTimeoutMinutes, 5,);
},);

test("store settings lower a payment deadline above 120 minutes to 120", () => {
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
