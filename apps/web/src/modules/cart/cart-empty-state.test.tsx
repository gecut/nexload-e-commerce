import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CartEmptyState } from "./cart-empty-state";

const categories = [1, 2, 3, 4, 5, 6, 7].map((n) => ({
  id: n,
  slug: `category-${n}`,
  title: `دسته ${n}`,
}));

test("the chips are the first six site categories, linking to /shop/c/<slug>", () => {
  const html = renderToStaticMarkup(<CartEmptyState categories={categories} />);
  const links = html.match(/<a [^>]*href="\/shop\/c\/[^"]*"[^>]*>/g) ?? [];

  assert.equal(links.length, 6);
  links.forEach((link, index) => {
    assert.match(link, new RegExp(`href="/shop/c/category-${index + 1}"`));
    assert.match(link, /class="[^"]*\bmin-h-control-sm\b/);
  });
  assert.doesNotMatch(html, /category-7/);
  assert.doesNotMatch(html, /\/shop\?category=/);
});

test("without categories the chip block is hidden", () => {
  const html = renderToStaticMarkup(<CartEmptyState categories={[]} />);

  assert.doesNotMatch(html, /\/shop\/c\//);
  assert.doesNotMatch(html, /دسته‌بندی‌های محبوب/);
  assert.match(html, /href="\/shop"/);
});
