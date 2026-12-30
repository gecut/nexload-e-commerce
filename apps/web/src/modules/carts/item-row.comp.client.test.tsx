import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { CartItemData } from "./_state.types";

import { CartItemRow } from "./item-row.comp.client";

const item: CartItemData = {
  appliedTier: null,
  baseUnitPrice: 189000,
  id: 100,
  lineTotal: 189000,
  nextTier: null,
  pricingSource: "base",
  product: {
    id: 1,
    image: null,
    slug: "autumn-beanie",
    title: "کلاه تریکو پاییزی",
  },
  quantity: 1,
  savingsAmount: 0,
  unitPrice: 189000,
  variant: { id: 7, sku: "KLT-1", title: "مشکی" },
};

test("the product title link is a control tall and clamps the title inside it", () => {
  const markup = renderToStaticMarkup(
    <CartItemRow
      discountText={null}
      isPending={false}
      item={item}
      nextTier={null}
      normalUnitPrice={null}
      onQuantityChange={() => {}}
      onRemove={() => {}}
    />,
  );
  const links = [
    ...markup.matchAll(
      /<a class="([^"]*)" href="\/shop\/autumn-beanie">(.*?)<\/a>/g,
    ),
  ];
  // The thumbnail link holds the image frame; the title link holds only text.
  const titleLink = links.find(
    ([, , inner]) => !(inner ?? "").includes("<div"),
  );

  assert.ok(titleLink);
  assert.match(titleLink[1] ?? "", /\bmin-h-control-sm\b/);
  assert.match(titleLink[2] ?? "", /<span class="line-clamp-1">/);
});
