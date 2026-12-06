import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { OutOfStock } from "./_out-of-stock.comp.client";

test("the out-of-stock panel says so, keeps wishlist and share, and offers no purchase", () => {
  const html = renderToStaticMarkup(
    <OutOfStock productId={7} productTitle="محصول آزمایشی" />,
  );

  assert.match(html, /این کالا در حال حاضر موجود نیست\./);
  assert.match(html, /افزودن به علاقه‌مندی/);
  assert.match(html, /اشتراک‌گذاری/);
  assert.match(html, /href="\/shop"/);
  assert.doesNotMatch(html, /افزودن به سبد/);
  assert.doesNotMatch(html, /role="radio/);
});
