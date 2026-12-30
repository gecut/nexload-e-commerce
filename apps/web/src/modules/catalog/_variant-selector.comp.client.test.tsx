import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { checkedRadioValues, radioInputs } from "@/shared/lib";

import { VariantSelector, type VariantSelectorProps } from "./_variant-selector.comp.client";

type Offered = VariantSelectorProps["variants"][number];

// Literal fixtures: track B has no seeded database.
const variant = (id: number, title: string, changes: Partial<Offered> = {}): Offered =>
  ({ id, inCartQuantity: 0, isSoldOut: false, title, unitPrice: 100_000, ...changes });

const variants = [
  variant(21, "مدل یک"),
  variant(22, "مدل دو"),
  variant(23, "مدل سه"),
];

function renderTiles(selectedIndex: number, offered = variants, haveOnePrice = true) {
  const selected = offered[selectedIndex];

  assert.ok(selected);

  return renderToStaticMarkup(
    <VariantSelector haveOnePrice={haveOnePrice} onSelect={() => {}} selected={selected} variants={offered} />,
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
  const html = renderTiles(1, [variant(21, "مدل یک"), variant(22, "مدل دو", { isSoldOut: true })]);

  assert.equal(html.match(/ناموجود/g)?.length, 1);
  assert.deepEqual(checkedRadioValues(html), ["22"]);
  assert.doesNotMatch(html, /disabled=""/);
});

test("the tiles show their prices only when the models differ in price", () => {
  const offered = [variant(21, "مدل یک"), variant(22, "مدل دو", { unitPrice: 80_000 })];

  assert.match(renderTiles(0, offered, false), /۱۰۰٬۰۰۰[\s\S]*۸۰٬۰۰۰/);
  assert.doesNotMatch(renderTiles(0), /۱۰۰٬۰۰۰/);
});

test("a tile shows how many of its model are in the cart", () => {
  assert.match(renderTiles(0, [variant(21, "مدل یک", { inCartQuantity: 6 })]), /aria-label="۶ عدد در سبد"/);
});
