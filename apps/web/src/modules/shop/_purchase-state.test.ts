import assert from "node:assert/strict";
import test from "node:test";

import type { AwaitedProduct } from "./types";

import {
  activeTier,
  availableVariants,
  isOutOfStock,
  lineTotal,
  maxQuantity,
  selectedVariant,
} from "./_purchase-state";

type Variant = AwaitedProduct["variants"][number];

// Literal fixture: track B has no seeded database. The tiers are stored out
// of order on purpose, because the panel sorts them by minimum quantity.
const tiered: Variant = {
  active: true,
  id: 11,
  price: 100_000,
  pricingTiers: [
    { discountBasisPoints: 1000, minimumQuantity: 10, unitPrice: 90_000 },
    { discountBasisPoints: 500, minimumQuantity: 5, unitPrice: 95_000 },
    { discountBasisPoints: 2000, minimumQuantity: 20, unitPrice: 80_000 },
  ],
  sku: "TIER-11",
  stockQuantity: 50,
  title: "مدل پله‌ای",
};

const plain: Variant = {
  active: true,
  id: 12,
  price: 250_000,
  pricingTiers: [],
  sku: "PLAIN-12",
  stockQuantity: 2,
  title: "مدل ساده",
};

const variants = [tiered, plain];

test("keeps only active variants with stock", () => {
  assert.deepEqual(availableVariants(variants), [tiered, plain]);
  assert.deepEqual(availableVariants([tiered, { ...plain, stockQuantity: 0 }]), [tiered]);
  assert.deepEqual(availableVariants([{ ...tiered, active: false }, plain]), [plain]);
});

test("selects the variant by id and falls back to the first available one", () => {
  assert.equal(selectedVariant(variants, "12"), plain);
  assert.equal(selectedVariant(variants, "11"), tiered);
  assert.equal(selectedVariant(variants, "999"), tiered);
  assert.equal(selectedVariant(variants, ""), tiered);
  assert.equal(selectedVariant([{ ...tiered, active: false }, plain], "11"), plain);
  assert.equal(selectedVariant([{ ...tiered, stockQuantity: 0 }], "11"), undefined);
});

test("is out of stock when no variant is active with stock", () => {
  assert.equal(isOutOfStock(variants), false);
  assert.equal(
    isOutOfStock([{ ...tiered, stockQuantity: 0 }, { ...plain, stockQuantity: 0 }]),
    true,
  );
  assert.equal(isOutOfStock([{ ...tiered, active: false }]), true);
  assert.equal(isOutOfStock([]), true);
});

test("caps the quantity at the stock and the policy maximum", () => {
  assert.equal(maxQuantity(tiered, Number.POSITIVE_INFINITY), 50);
  assert.equal(maxQuantity(tiered, 30), 30);
  assert.equal(maxQuantity(plain, Number.POSITIVE_INFINITY), 2);
});

test("applies the highest tier whose minimum the quantity reaches", () => {
  assert.equal(activeTier(tiered, 1), undefined);
  assert.equal(activeTier(tiered, 4), undefined);
  assert.equal(activeTier(tiered, 5)?.minimumQuantity, 5);
  assert.equal(activeTier(tiered, 9)?.minimumQuantity, 5);
  assert.equal(activeTier(tiered, 10)?.minimumQuantity, 10);
  assert.equal(activeTier(tiered, 19)?.minimumQuantity, 10);
  assert.equal(activeTier(tiered, 20)?.minimumQuantity, 20);
  assert.equal(activeTier(tiered, 50)?.minimumQuantity, 20);
  assert.equal(activeTier(plain, 2), undefined);
});

test("prices the line with the active tier or the base price", () => {
  assert.equal(lineTotal(tiered, 1), 100_000);
  assert.equal(lineTotal(tiered, 4), 400_000);
  assert.equal(lineTotal(tiered, 5), 475_000);
  assert.equal(lineTotal(tiered, 9), 855_000);
  assert.equal(lineTotal(tiered, 10), 900_000);
  assert.equal(lineTotal(tiered, 19), 1_710_000);
  assert.equal(lineTotal(tiered, 20), 1_600_000);
  assert.equal(lineTotal(plain, 1), 250_000);
  assert.equal(lineTotal(plain, 2), 500_000);
});
