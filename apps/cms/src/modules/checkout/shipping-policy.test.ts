import assert from "node:assert/strict";
import test from "node:test";

import {
  availableShippingMethods,
  freeShippingGap,
  resolveProvinceCode,
  type ShippingContext,
  shippingCost,
  type ShippingRule,
  trackingUrl,
} from "./shipping-policy";

const rule: ShippingRule = {
  active: true,
  freeAbove: null,
  id: 1,
  maximumOrderAmount: null,
  minimumItemCount: null,
  minimumOrderAmount: null,
  paymentMode: "prepaid",
  price: 50_000,
  provinces: [],
  sortOrder: 0,
};

const context: ShippingContext = {
  discountedSubtotal: 200_000,
  globalFreeThreshold: null,
  itemCount: 1,
  provinceCode: null,
};

const ids = (methods: ShippingRule[]) => methods.map((method) => method.id);

test("a province typed with Arabic letters and double spaces resolves to the same code", () => {
  assert.equal(resolveProvinceCode("آذربایجان شرقی"), "east-azerbaijan");
  assert.equal(resolveProvinceCode(" آذربايجان  شرقي "), "east-azerbaijan");
  assert.equal(resolveProvinceCode("ناکجا"), null);
});

test("a province written with a leading «استان» word resolves", () => {
  assert.equal(resolveProvinceCode("استان تهران"), "tehran");
});

test("a method limited to a province is offered there and nowhere else", () => {
  const limited: ShippingRule = { ...rule, id: 2, provinces: ["tehran"] };
  assert.deepEqual(ids(availableShippingMethods([limited], { ...context, provinceCode: "tehran" })), [2]);
  assert.deepEqual(ids(availableShippingMethods([limited], { ...context, provinceCode: "east-azerbaijan" })), []);
});

test("an unresolved province keeps only methods without a province list", () => {
  const limited: ShippingRule = { ...rule, id: 2, provinces: ["tehran"] };
  const open = { ...rule, id: 3 };
  assert.deepEqual(ids(availableShippingMethods([limited, open], { ...context, provinceCode: null })), [3]);
});

test("inactive methods are not offered", () => {
  assert.deepEqual(ids(availableShippingMethods([{ ...rule, active: false }], context)), []);
});

test("methods are sorted by sortOrder, then id", () => {
  const methods = [
    { ...rule, id: 5, sortOrder: 2 },
    { ...rule, id: 4, sortOrder: 1 },
    { ...rule, id: 3, sortOrder: 2 },
  ];
  assert.deepEqual(ids(availableShippingMethods(methods, context)), [4, 3, 5]);
});

test("amount and item-count limits are inclusive", () => {
  const limited = {
    ...rule,
    maximumOrderAmount: 500_000,
    minimumItemCount: 12,
    minimumOrderAmount: 100_000,
  };
  const offered = (discountedSubtotal: number, itemCount: number) =>
    ids(availableShippingMethods([limited], { ...context, discountedSubtotal, itemCount }));

  assert.deepEqual(offered(100_000, 12), [1]);
  assert.deepEqual(offered(500_000, 12), [1]);
  assert.deepEqual(offered(99_999, 12), []);
  assert.deepEqual(offered(500_001, 12), []);
  assert.deepEqual(offered(200_000, 11), []);
});

test("pay-on-delivery adds nothing to the order", () => {
  const method = { ...rule, freeAbove: 1_000_000, paymentMode: "pay-on-delivery" as const, price: 80_000 };
  assert.equal(shippingCost(method, context), 0);
  assert.equal(freeShippingGap(method, context), null);
});

test("without any threshold the price applies and there is no gap", () => {
  assert.equal(shippingCost({ ...rule, price: 60_000 }, context), 60_000);
  assert.equal(freeShippingGap(rule, context), null);
});

test("the method threshold overrides the global one", () => {
  const context = { discountedSubtotal: 900_000, globalFreeThreshold: 500_000, itemCount: 1, provinceCode: null };
  assert.equal(shippingCost({ ...rule, freeAbove: 1_000_000, price: 60_000 }, context), 60_000);
  assert.equal(shippingCost({ ...rule, freeAbove: null, price: 60_000 }, context), 0);
  assert.equal(freeShippingGap({ ...rule, freeAbove: 1_000_000 }, context), 100_000);
  assert.equal(freeShippingGap({ ...rule, freeAbove: null }, context), 0);
});

test("reaching the threshold exactly makes shipping free", () => {
  const atThreshold = { ...context, discountedSubtotal: 1_000_000 };
  assert.equal(shippingCost({ ...rule, freeAbove: 1_000_000, price: 60_000 }, atThreshold), 0);
});

test("a threshold of 0 makes shipping always free, on the method or globally", () => {
  const empty = { ...context, discountedSubtotal: 0 };
  assert.equal(shippingCost({ ...rule, freeAbove: 0, price: 60_000 }, empty), 0);
  assert.equal(freeShippingGap({ ...rule, freeAbove: 0 }, empty), 0);
  assert.equal(shippingCost({ ...rule, price: 60_000 }, { ...empty, globalFreeThreshold: 0 }), 0);
  assert.equal(freeShippingGap(rule, { ...empty, globalFreeThreshold: 0 }), 0);
});

test("a tracking link encodes the code", () => {
  assert.equal(trackingUrl("https://tracking.post.ir/?id={code}", "12 34"), "https://tracking.post.ir/?id=12%2034");
  assert.equal(trackingUrl(null, "1"), null);
  assert.equal(trackingUrl("https://x/{code}", null), null);
});
