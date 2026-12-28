import assert from "node:assert/strict";
import test from "node:test";

import { nextTierHint } from "./_next-tier.util";

test("the hint counts the units missing to the next tier and its whole percent", () => {
  assert.deepEqual(
    nextTierHint({
      nextTier: { discountBasisPoints: 2000, minimumQuantity: 12 },
      pricingSource: "base",
      quantity: 6,
    }),
    { discountPercent: 20, isFromNormalPrice: false, missingQuantity: 6, targetQuantity: 12 },
  );
});

test("there is no hint without a tier ahead of the quantity", () => {
  assert.equal(nextTierHint({ nextTier: null, pricingSource: "base", quantity: 6 }), null);
  assert.equal(
    nextTierHint({
      nextTier: { discountBasisPoints: 1000, minimumQuantity: 6 },
      pricingSource: "tier",
      quantity: 6,
    }),
    null,
  );
});

test("during a sale the hint says that its percent counts from the normal price", () => {
  const hint = nextTierHint({
    nextTier: { discountBasisPoints: 3000, minimumQuantity: 12 },
    pricingSource: "sale",
    quantity: 6,
  });

  assert.equal(hint?.isFromNormalPrice, true);
});
