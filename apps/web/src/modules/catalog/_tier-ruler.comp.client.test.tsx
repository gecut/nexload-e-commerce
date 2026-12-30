import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { TierRuler } from "./_tier-ruler.comp.client";

// Literal fixture: track B has no seeded database.
const stops = [
  { isCurrent: false, isReachable: true, minimumQuantity: 1, unitPrice: 109_000 },
  { isCurrent: true, isReachable: true, minimumQuantity: 6, unitPrice: 98_000 },
  { isCurrent: false, isReachable: false, minimumQuantity: 12, unitPrice: 87_000 },
];

const render = (shown = stops) => renderToStaticMarkup(<TierRuler onQuantityChange={() => {}} stops={shown} />);

test("the ruler has a single-unit stop and one stop per tier, ascending, each with its unit price", () => {
  const labels = [...render().matchAll(/aria-label="([^"]+)"/g)].map((found) => found[1]);

  assert.deepEqual(labels, [
    "خرید تکی، هر عدد ۱۰۹٬۰۰۰ تومان",
    "خرید ۶ عدد به بالا، هر عدد ۹۸٬۰۰۰ تومان",
    "خرید ۱۲ عدد به بالا، هر عدد ۸۷٬۰۰۰ تومان",
  ]);
});

test("the current stop is selected", () => {
  assert.match(render(), /aria-label="خرید ۶ عدد[^"]*" role="radio" aria-checked="true"/);
});

test("a stop out of reach is disabled", () => {
  assert.match(render(), /disabled=""[^>]*aria-label="خرید ۱۲ عدد|aria-label="خرید ۱۲ عدد[^>]*disabled=""/);
});

test("a sold-out variant keeps its prices to read, and no stop can be pressed", () => {
  const html = render(stops.map((stop) => ({ ...stop, isReachable: false })));

  assert.equal(html.match(/<button[^>]*disabled=""/g)?.length, 3);
});

test("one price for every quantity renders no ruler", () => {
  assert.equal(render(stops.slice(0, 1)), "");
});
