import assert from "node:assert/strict";
import test from "node:test";

import { cardDiscount, cardPrice } from "./_card-price.util";

const prices = {
  basePrice: null,
  discountPercent: null,
  maximumPrice: 100_000,
  minimumPrice: 100_000,
  minimumTierPrice: null,
  quantityPrices: [],
};

const quantityPrices = [
  { minimumQuantity: 6, unitPrice: 90_000 },
  { minimumQuantity: 24, unitPrice: 70_000 },
];

test("a product with a price range shows its entry price with «از»", () => {
  assert.deepEqual(cardPrice({ ...prices, maximumPrice: 500_000 }), {
    amount: 100_000,
    baseAmount: null,
    prefix: "از",
  });
});

test("a product with one price shows that price without a prefix", () => {
  assert.equal(cardPrice(prices)?.prefix, null);
});

test("a quantity between thresholds takes the lower threshold", () => {
  const tiered = { ...prices, quantityPrices };

  assert.equal(cardPrice(tiered, 1)?.amount, 100_000);
  assert.equal(cardPrice(tiered, 12)?.amount, 90_000);
  assert.equal(cardPrice(tiered, 50)?.amount, 70_000);
});

test("a sale strikes the normal price of the variant it belongs to", () => {
  const onSale = { ...prices, basePrice: 125_000, discountPercent: 20 };

  assert.deepEqual(cardPrice(onSale), { amount: 100_000, baseAmount: 125_000, prefix: null });
});

test("a quantity price that replaced the sale price strikes nothing", () => {
  const onSale = { ...prices, basePrice: 125_000, discountPercent: 20, quantityPrices };

  assert.equal(cardPrice(onSale, 6)?.baseAmount, null);
  // The sale stays the lower price at six units: the quantity price is the sale price itself.
  assert.equal(
    cardPrice({ ...onSale, quantityPrices: [{ minimumQuantity: 6, unitPrice: 100_000 }] }, 6)?.baseAmount,
    125_000,
  );
});

test("a product without a variant to sell has no price, never a price of zero", () => {
  assert.equal(cardPrice({ ...prices, maximumPrice: 0, minimumPrice: 0 }), null);
});

test("the chip says «تا» only when the shown price has another discount than the largest", () => {
  assert.equal(cardDiscount(prices), null);
  assert.deepEqual(cardDiscount({ ...prices, basePrice: 125_000, discountPercent: 20 }), { isUpTo: false, percent: 20 });
  assert.deepEqual(cardDiscount({ ...prices, basePrice: 125_000, discountPercent: 35 }), { isUpTo: true, percent: 35 });
  // The cheapest variant is not on sale, another one is.
  assert.deepEqual(cardDiscount({ ...prices, discountPercent: 35 }), { isUpTo: true, percent: 35 });
});
