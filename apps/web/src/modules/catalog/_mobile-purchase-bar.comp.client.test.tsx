import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { MobilePurchaseBar } from "./_mobile-purchase-bar.comp.client";

test("the bar marks itself so the page reserves room for it after the footer", () => {
  const markup = renderToStaticMarkup(
    <MobilePurchaseBar
      checkout={{ href: "/checkout", run: () => {} }}
      inCartQuantity={0}
      isItemPending={false}
      lineTotal={169000}
      max={10}
      onAdd={() => {}}
      onQuantityChange={() => {}}
      onRemove={() => {}}
      pending={false}
      productTitle="کلاه"
    />,
  );

  assert.match(markup, /^<div data-mobile-purchase-bar=""/);
});
