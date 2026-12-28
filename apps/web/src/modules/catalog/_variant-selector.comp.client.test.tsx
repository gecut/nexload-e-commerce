import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { checkedRadioValues, radioInputs } from "@/shared/lib";

import type { PurchaseVariant } from "./_purchase-state.util";

import { VariantSelector } from "./_variant-selector.comp.client";

// Literal fixtures: track B has no seeded database.
function variant(
  id: number,
  title: string,
  overrides: Partial<PurchaseVariant> = {},
): PurchaseVariant {
  return {
    active: true,
    id,
    price: 100_000,
    pricingTiers: [],
    sale: null,
    sku: `SKU-${id}`,
    stockQuantity: 10,
    title,
    ...overrides,
  };
}

const variants = [
  variant(21, "مدل یک"),
  variant(22, "مدل دو"),
  variant(23, "مدل سه"),
];

const now = new Date("2026-12-20T08:30:00.000Z");

function renderTiles(selectedIndex: number, offered = variants, at = now) {
  const selected = offered[selectedIndex];

  assert.ok(selected);

  return renderToStaticMarkup(
    <VariantSelector
      cartQuantities={new Map()}
      now={at}
      onSelect={() => {}}
      selected={selected}
      variants={offered}
    />,
  );
}

test("each variant tile renders one native radio input", () => {
  const inputs = radioInputs(renderTiles(0));

  assert.equal(inputs.length, variants.length);

  for (const item of variants) {
    assert.ok(
      inputs.some((input) => input.includes(`value="${item.id}"`)),
      `a radio input for variant ${item.id}`,
    );
  }
});

test("only the selected variant's radio input is checked", () => {
  assert.deepEqual(checkedRadioValues(renderTiles(1)), ["22"]);
});

test("each tile is a label that wraps its radio input, so pressing the tile selects it", () => {
  const html = renderTiles(0);
  const labels =
    html.match(/<label[^>]*data-slot="radio-content"[\s\S]*?<\/label>/g) ?? [];

  assert.equal(labels.length, variants.length);

  for (const label of labels) {
    assert.equal(radioInputs(label).length, 1);
  }
});

test("a sold-out variant is marked and can still be chosen", () => {
  const html = renderTiles(1, [variant(21, "مدل یک"), variant(22, "مدل دو", { stockQuantity: 0 })]);

  assert.equal(html.match(/ناموجود/g)?.length, 1);
  assert.deepEqual(checkedRadioValues(html), ["22"]);
  assert.doesNotMatch(html, /disabled=""/);
});

test("the tile prices follow a sale and its end", () => {
  const endsAt = "2026-12-29T14:30:00.000Z";
  const offered = [
    variant(21, "مدل یک"),
    variant(22, "مدل دو", { sale: { endsAt, price: 80_000, startsAt: now.toISOString() } }),
  ];

  assert.match(renderTiles(0, offered), /۸۰٬۰۰۰/);
  // After the end every model costs the same again, so the tiles show no price.
  assert.doesNotMatch(renderTiles(0, offered, new Date(endsAt)), /۸۰٬۰۰۰|۱۰۰٬۰۰۰/);
});
