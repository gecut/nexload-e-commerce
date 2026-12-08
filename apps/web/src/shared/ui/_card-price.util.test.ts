import assert from "node:assert/strict";
import test from "node:test";

import { cardPrice } from "./_card-price.util";

const tiers = [
  { minimumQuantity: 6, unitPrice: 90_000 },
  { minimumQuantity: 24, unitPrice: 70_000 },
];

test("a product with a price range shows its entry price with «از»", () => {
  assert.deepEqual(
    cardPrice({
      maximumPrice: 500_000,
      minimumPrice: 300_000,
      quantityPrices: [],
    }),
    {
      amount: 300_000,
      baseAmount: null,
      nextTier: null,
      prefix: "از",
      tier: null,
    },
  );
});

test("a product with one price shows that price without a prefix", () => {
  assert.equal(
    cardPrice({
      maximumPrice: 300_000,
      minimumPrice: 300_000,
      quantityPrices: [],
    }).prefix,
    null,
  );
});

test("one unit leads with the entry price and points at the deepest quantity price", () => {
  const price = cardPrice({
    maximumPrice: 100_000,
    minimumPrice: 100_000,
    quantityPrices: tiers,
  });

  assert.equal(price.amount, 100_000);
  assert.equal(price.tier, null);
  assert.deepEqual(price.nextTier, tiers[1]);
});

test("a quantity between thresholds takes the lower threshold and strikes the single price", () => {
  const price = cardPrice(
    { maximumPrice: 100_000, minimumPrice: 100_000, quantityPrices: tiers },
    12,
  );

  assert.equal(price.amount, 90_000);
  assert.equal(price.baseAmount, 100_000);
  assert.deepEqual(price.tier, tiers[0]);
  assert.deepEqual(price.nextTier, tiers[1]);
});

test("the deepest quantity price has nothing further to point at", () => {
  const price = cardPrice(
    { maximumPrice: 100_000, minimumPrice: 100_000, quantityPrices: tiers },
    50,
  );

  assert.equal(price.amount, 70_000);
  assert.equal(price.nextTier, null);
});
