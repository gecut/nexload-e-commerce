import assert from "node:assert/strict";
import test from "node:test";

import type { CustomOrderCatalog } from "./_wizard-state.util";

import { reviewChoice } from "./_wizard-flow.util";

type ShippingMethod = CustomOrderCatalog["shippingMethods"][number];

const post: ShippingMethod = {
  deliveryEstimate: "۲ تا ۴ روز کاری",
  description: null,
  freeAbove: null,
  id: 5,
  maximumOrderAmount: null,
  minimumItemCount: null,
  minimumOrderAmount: null,
  paymentMode: "prepaid",
  price: 120_000,
  provider: "post",
  provinces: [],
  title: "پست پیشتاز",
};
const tehran = { id: 1, isDefault: true, province: "تهران" };
const order = { goodsTotal: 50_000_000, totalQuantity: 320 };
const nothingPicked = { addressId: "", shippingMethodId: "" };

const choose = (methods: ShippingMethod[], goods = order, address = tehran) =>
  reviewChoice([address], methods, goods, nothingPicked);

test("a method shows the shipping cost that the order will be stored with", () => {
  const priceFor = (method: Partial<ShippingMethod>) => choose([{ ...post, ...method }]).method?.price;

  assert.equal(priceFor({ freeAbove: null }), 120_000);
  assert.equal(priceFor({ freeAbove: 50_000_001 }), 120_000);
  assert.equal(priceFor({ freeAbove: 50_000_000 }), 0);
  assert.equal(priceFor({ paymentMode: "pay-on-delivery" }), 0);
});

test("a method of one province is offered to an address there, and to no other", () => {
  const courier = { ...post, id: 6, provinces: ["tehran"] };

  assert.deepEqual(choose([courier]).shippingMethods.map(({ id }) => id), [6]);
  assert.deepEqual(choose([courier], order, { ...tehran, province: "اصفهان" }).shippingMethods, []);
});

test("a method whose limits the order does not meet is not offered", () => {
  const offered = (method: Partial<ShippingMethod>) => choose([{ ...post, ...method }]).shippingMethods.length === 1;

  assert.equal(offered({ minimumOrderAmount: 50_000_001 }), false);
  assert.equal(offered({ maximumOrderAmount: 49_999_999 }), false);
  assert.equal(offered({ minimumItemCount: 321 }), false);
  assert.equal(offered({ maximumOrderAmount: 50_000_000, minimumItemCount: 320, minimumOrderAmount: 50_000_000 }), true);
});
