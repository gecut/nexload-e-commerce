import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { TierRuler } from "./_tier-ruler.comp.client";

// Literal fixture: track B has no seeded database.
const stops = [
  { minimumQuantity: 1, unitPrice: 109_000 },
  { minimumQuantity: 6, unitPrice: 98_000 },
  { minimumQuantity: 12, unitPrice: 87_000 },
];

function render(quantity: number, max = 10) {
  return renderToStaticMarkup(
    <TierRuler max={max} onQuantityChange={() => {}} quantity={quantity} stops={stops} />,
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

test("a sold-out variant keeps its prices to read, and no stop can be pressed", () => {
  const html = render(1, 0);

  assert.equal(html.match(/<button[^>]*disabled=""/g)?.length, stops.length);
});

test("one price for every quantity renders no ruler", () => {
  const html = renderToStaticMarkup(
    <TierRuler max={10} onQuantityChange={() => {}} quantity={1} stops={stops.slice(0, 1)} />,
  );

  assert.equal(html, "");
});
