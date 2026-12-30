import assert from "node:assert/strict";
import test from "node:test";

import { cartAmounts, cartSavings } from "./_savings.util";

test("sale and quantity savings are counted apart", () => {
  assert.deepEqual(
    cartSavings([
      { pricingSource: "sale", savingsAmount: 40_000 },
      { pricingSource: "tier", savingsAmount: 150_000 },
      { pricingSource: "base", savingsAmount: 0 },
      { pricingSource: "sale", savingsAmount: 5_000 },
    ]),
    { sale: 45_000, tier: 150_000 },
  );
  assert.deepEqual(cartSavings([]), { sale: 0, tier: 0 });
});

const items = [
  { pricingSource: "sale", savingsAmount: 45_000 },
  { pricingSource: "tier", savingsAmount: 150_000 },
  { pricingSource: "base", savingsAmount: 0 },
] as const;

test("a cart with a sale, a quantity price and a code tells each saving and their sum", () => {
  assert.deepEqual(cartAmounts({ items, subtotal: 800_000 }, 720_000), {
    code: 80_000,
    normal: 995_000,
    payable: 720_000,
    saved: 275_000,
    sale: 45_000,
    tier: 150_000,
  });
});

test("without a code the amount to pay is the sum of the lines", () => {
  assert.deepEqual(cartAmounts({ items, subtotal: 800_000 }, null), {
    code: 0,
    normal: 995_000,
    payable: 800_000,
    saved: 195_000,
    sale: 45_000,
    tier: 150_000,
  });
});

test("a cart at its normal prices saves nothing", () => {
  assert.deepEqual(cartAmounts({ items: [{ pricingSource: "base", savingsAmount: 0 }], subtotal: 100_000 }, null), {
    code: 0,
    normal: 100_000,
    payable: 100_000,
    saved: 0,
    sale: 0,
    tier: 0,
  });
});

test("an empty cart and a code that takes everything are plain numbers too", () => {
  assert.deepEqual(cartAmounts({ items: [], subtotal: 0 }, null), { code: 0, normal: 0, payable: 0, saved: 0, sale: 0, tier: 0 });
  assert.deepEqual(cartAmounts({ items: [], subtotal: 5_000 }, 0), { code: 5_000, normal: 5_000, payable: 0, saved: 5_000, sale: 0, tier: 0 });
});
