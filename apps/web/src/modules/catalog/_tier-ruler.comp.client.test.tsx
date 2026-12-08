import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { PurchaseVariant } from "./_purchase-state.util";

import { TierRuler } from "./_tier-ruler.comp.client";

// Literal fixture: track B has no seeded database.
const variant: PurchaseVariant = {
  active: true,
  id: 31,
  price: 109_000,
  pricingTiers: [
    { discountBasisPoints: 2018, minimumQuantity: 12, unitPrice: 87_000 },
    { discountBasisPoints: 1009, minimumQuantity: 6, unitPrice: 98_000 },
  ],
  sku: "SKU-31",
  stockQuantity: 10,
  title: "کرم",
};

function render(quantity: number) {
  return renderToStaticMarkup(
    <TierRuler max={variant.stockQuantity} onQuantityChange={() => {}} quantity={quantity} variant={variant} />,
  );
}

test("the ruler has a single-unit stop and one stop per tier, ascending, each with its unit price", () => {
  const html = render(1);
  const labels = [...html.matchAll(/aria-label="([^"]+)"/g)].map((found) => found[1]);

  assert.deepEqual(labels, [
    "خرید تکی، هر عدد ۱۰۹٬۰۰۰ تومان",
    "خرید ۶ عدد به بالا، هر عدد ۹۸٬۰۰۰ تومان",
    "خرید ۱۲ عدد به بالا، هر عدد ۸۷٬۰۰۰ تومان",
  ]);
});

test("the stop of the current quantity's tier is selected", () => {
  const html = render(7);

  assert.match(html, /aria-label="خرید ۶ عدد[^"]*" role="radio" aria-checked="true"/);
});

test("a tier above the stock is disabled", () => {
  assert.match(render(1), /disabled=""[^>]*aria-label="خرید ۱۲ عدد|aria-label="خرید ۱۲ عدد[^>]*disabled=""/);
});

test("a variant without tiers renders no ruler", () => {
  const html = renderToStaticMarkup(
    <TierRuler max={10} onQuantityChange={() => {}} quantity={1} variant={{ ...variant, pricingTiers: [] }} />,
  );

  assert.equal(html, "");
});
