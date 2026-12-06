import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { ProductActions } from "./_product-actions.comp.client";

function render(mode: "add" | "in-cart" | "out-of-stock") {
  return renderToStaticMarkup(
    <ProductActions
      isAdding={false}
      mode={mode}
      onAdd={() => {}}
      onOpenCart={() => {}}
      productId={7}
      productTitle="محصول آزمایشی"
      purchaseMessage={null}
    />,
  );
}

test("an out-of-stock product keeps wishlist and share and has no add button", () => {
  const html = render("out-of-stock");

  assert.match(html, /افزودن به علاقه‌مندی/);
  assert.match(html, /اشتراک‌گذاری/);
  assert.doesNotMatch(html, /افزودن به سبد/);
  assert.doesNotMatch(html, /تکمیل خرید/);
});

test("add mode shows the add button", () => {
  assert.match(render("add"), /افزودن به سبد خرید/);
});

test("in-cart mode shows checkout and the cart link, not the add button", () => {
  const html = render("in-cart");

  assert.match(html, /تکمیل خرید و تسویه حساب/);
  assert.match(html, /مشاهده سبد/);
  assert.doesNotMatch(html, /افزودن به سبد/);
});
