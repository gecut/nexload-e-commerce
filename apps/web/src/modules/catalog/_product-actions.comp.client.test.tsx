import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { CartProvider } from "@/modules/carts/features";
import { OverlayProvider } from "@/shared/ui";

import { ProductActions } from "./_product-actions.comp.client";

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};

// The checkout link reads the router and the cart, as it does inside the storefront layout.
function render(mode: "add" | "in-cart" | "out-of-stock") {
  return renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <OverlayProvider>
        <CartProvider>
        <ProductActions
          isAdding={false}
          mode={mode}
          onAdd={() => {}}
          productId={7}
          purchaseMessage={null}
        />
        </CartProvider>
      </OverlayProvider>
    </AppRouterContext.Provider>,
  );
}

test("an out-of-stock product keeps a labelled wishlist button and has no add button", () => {
  const html = render("out-of-stock");

  assert.match(html, /<span[^>]*>افزودن به علاقه‌مندی‌ها<\/span>/);
  assert.doesNotMatch(html, /افزودن به سبد/);
  assert.doesNotMatch(html, /تکمیل خرید/);
});

test("add mode shows the add button", () => {
  assert.match(render("add"), /افزودن به سبد/);
});

test("add mode pairs the add button with an icon-only wishlist heart", () => {
  assert.match(render("add"), /aria-label="افزودن به علاقه‌مندی‌ها"/);
});

test("in-cart mode shows checkout, not the add button", () => {
  const html = render("in-cart");

  assert.match(html, /تکمیل خرید/);
  assert.match(html, /href="\/checkout"/);
  assert.doesNotMatch(html, /افزودن به سبد/);
});
