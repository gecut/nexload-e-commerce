import assert from "node:assert/strict";
import test from "node:test";

import { cardPrice } from "./_card-price.util";

test("a product with a price range shows its entry price with «از»", () => {
  assert.deepEqual(
    cardPrice({
      maximumPrice: 500_000,
      minimumPrice: 300_000,
      minimumTierPrice: null,
    }),
    { amount: 300_000, prefix: "از" },
  );
});

test("a product with one price shows that price without a prefix", () => {
  assert.deepEqual(
    cardPrice({
      maximumPrice: 300_000,
      minimumPrice: 300_000,
      minimumTierPrice: null,
    }),
    { amount: 300_000, prefix: null },
  );
});
