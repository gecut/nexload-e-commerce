import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { PurchaseVariant } from "./_purchase-state";

import { VariantSelector } from "./_variant-selector";

// Literal fixtures: track B has no seeded database.
function variant(id: number, title: string): PurchaseVariant {
  return {
    active: true,
    id,
    price: 100_000,
    pricingTiers: [],
    sku: `SKU-${id}`,
    stockQuantity: 10,
    title,
  };
}

const variants = [variant(21, "مدل یک"), variant(22, "مدل دو"), variant(23, "مدل سه")];

function renderTiles(selectedIndex: number) {
  const selected = variants[selectedIndex];

  assert.ok(selected);

  return renderToStaticMarkup(
    <VariantSelector
      cartQuantities={new Map()}
      onSelect={() => {}}
      selected={selected}
      selectedId={String(selected.id)}
      variants={variants}
    />,
  );
}

function radioInputs(html: string) {
  return html.match(/<input[^>]*type="radio"[^>]*>/g) ?? [];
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
  const inputs = radioInputs(renderTiles(1));
  const checked = inputs.filter((input) => /\schecked(=""|\s|>|\/)/.test(input));

  assert.equal(checked.length, 1);
  assert.ok(checked[0]?.includes('value="22"'));
});

test("each tile is a label that wraps its radio input, so pressing the tile selects it", () => {
  const html = renderTiles(0);
  const labels = html.match(/<label[^>]*data-slot="radio-content"[\s\S]*?<\/label>/g) ?? [];

  assert.equal(labels.length, variants.length);

  for (const label of labels) {
    assert.equal(radioInputs(label).length, 1);
  }
});
