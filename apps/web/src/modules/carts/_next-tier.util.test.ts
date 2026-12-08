import assert from "node:assert/strict";
import test from "node:test";

import { nextTierHint } from "./_next-tier.util";

test("the hint counts the units missing to the next tier and its whole percent", () => {
  assert.deepEqual(
    nextTierHint({
      nextTier: { discountBasisPoints: 2000, minimumQuantity: 12 },
      quantity: 6,
    }),
    { discountPercent: 20, missingQuantity: 6, targetQuantity: 12 },
  );
});

test("there is no hint without a tier ahead of the quantity", () => {
  assert.equal(nextTierHint({ nextTier: null, quantity: 6 }), null);
  assert.equal(
    nextTierHint({
      nextTier: { discountBasisPoints: 1000, minimumQuantity: 6 },
      quantity: 6,
    }),
    null,
  );
});
