import assert from "node:assert/strict";
import test from "node:test";

import type { PurchaseVariant } from "./_purchase-state.util";

import {
  isSoldOut,
  maxQuantity,
  offeredVariants,
  priceStops,
  saleEnd,
  selectedVariant,
  variantQuote,
} from "./_purchase-state.util";

const startsAt = "2026-12-20T08:30:00.000Z";
const endsAt = "2026-12-29T14:30:00.000Z";
const before = new Date("2026-12-20T08:29:59.999Z");
const during = new Date(startsAt);
const after = new Date(endsAt);

// Literal fixture: track B has no seeded database. The tiers are stored out
// of order on purpose, because the panel sorts them by minimum quantity.
const tiered: PurchaseVariant = {
  active: true,
  id: 11,
  price: 100_000,
  pricingTiers: [
    { discountBasisPoints: 1000, minimumQuantity: 10, unitPrice: 90_000 },
    { discountBasisPoints: 500, minimumQuantity: 5, unitPrice: 95_000 },
    { discountBasisPoints: 2000, minimumQuantity: 20, unitPrice: 80_000 },
  ],
  sale: null,
  sku: "TIER-11",
  stockQuantity: 50,
  title: "مدل پله‌ای",
};

const plain: PurchaseVariant = {
  active: true,
  id: 12,
  price: 250_000,
  pricingTiers: [],
  sale: null,
  sku: "PLAIN-12",
  stockQuantity: 2,
  title: "مدل ساده",
};

const onSale: PurchaseVariant = { ...tiered, sale: { endsAt, price: 88_000, startsAt } };
const soldOut: PurchaseVariant = { ...plain, id: 13, stockQuantity: 0 };
const variants = [soldOut, tiered, plain];

const lineTotal = (variant: PurchaseVariant, quantity: number, now = during) =>
  variantQuote(variant, quantity, now).lineTotal;

test("the page lists every active variant, the sold-out ones too", () => {
  assert.deepEqual(offeredVariants(variants), variants);
  assert.deepEqual(offeredVariants([{ ...tiered, active: false }, plain]), [plain]);
  assert.equal(isSoldOut(soldOut), true);
  assert.equal(isSoldOut(plain), false);
});

test("selects the variant by id, a sold-out one too, and falls back to the first one to buy", () => {
  assert.equal(selectedVariant(variants, "12"), plain);
  assert.equal(selectedVariant(variants, "13"), soldOut);
  assert.equal(selectedVariant(variants, "999"), tiered);
  assert.equal(selectedVariant(variants, ""), tiered);
  assert.equal(selectedVariant([{ ...tiered, active: false }, plain], "11"), plain);
});

test("with everything sold out the first variant is selected, so it can still be asked for", () => {
  assert.equal(selectedVariant([soldOut, { ...soldOut, id: 14 }], ""), soldOut);
  assert.equal(selectedVariant([{ ...tiered, active: false }], ""), undefined);
  assert.equal(selectedVariant([], ""), undefined);
});

test("caps the quantity at the stock", () => {
  assert.equal(maxQuantity(tiered), 50);
  assert.equal(maxQuantity(plain), 2);
});

test("prices the line with the highest tier the quantity reaches, or the base price", () => {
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

test("a sale changes the price exactly at its first moment and at its end", () => {
  assert.equal(lineTotal(onSale, 1, before), 100_000);
  assert.equal(lineTotal(onSale, 1, during), 88_000);
  assert.equal(lineTotal(onSale, 1, after), 100_000);
  assert.equal(saleEnd(onSale, before), null);
  assert.equal(saleEnd(onSale, during), endsAt);
  assert.equal(saleEnd(onSale, after), null);
});

test("the ruler has a stop for one piece and for each tier, lowest quantity first", () => {
  assert.deepEqual(priceStops(tiered, during), [
    { minimumQuantity: 1, unitPrice: 100_000 },
    { minimumQuantity: 5, unitPrice: 95_000 },
    { minimumQuantity: 10, unitPrice: 90_000 },
    { minimumQuantity: 20, unitPrice: 80_000 },
  ]);
  assert.deepEqual(priceStops(plain, during), [{ minimumQuantity: 1, unitPrice: 250_000 }]);
});

test("during a sale only the tiers below the sale price stay on the ruler", () => {
  assert.deepEqual(priceStops(onSale, during), [
    { minimumQuantity: 1, unitPrice: 88_000 },
    { minimumQuantity: 20, unitPrice: 80_000 },
  ]);
  assert.equal(priceStops(onSale, after).length, 4);
});
