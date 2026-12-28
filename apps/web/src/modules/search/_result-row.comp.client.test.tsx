import assert from "node:assert/strict";
import test from "node:test";

import { ListBox } from "react-aria-components";
import { renderToStaticMarkup } from "react-dom/server";

import { type SearchResultProduct, SearchResultRow } from "./_result-row.comp.client";

const prices = {
  basePrice: null,
  discountPercent: null,
  maximumPrice: 109_000,
  minimumPrice: 109_000,
  minimumTierPrice: null,
  quantityPrices: [],
};

const product: SearchResultProduct = {
  id: 7,
  image: null,
  inStock: true,
  priceChange: null,
  prices,
  slug: "visor-girls",
  title: "کلاه نقاب‌دار دخترانه",
};

function render(query: string, changes: Partial<SearchResultProduct> = {}) {
  return renderToStaticMarkup(
    <ListBox aria-label="پیشنهادها">
      <SearchResultRow product={{ ...product, ...changes }} query={query} />
    </ListBox>,
  );
}

test("the row links to the product page and is at least 56px tall", () => {
  const row = render("نقابدار").match(/<a [^>]*role="option"[^>]*>/)?.[0] ?? "";

  assert.match(row, /href="\/shop\/visor-girls"/);
  assert.match(row, /class="[^"]*\bmin-h-14\b/);
});

test("the active row changes its background with no transition", () => {
  const row = render("نقابدار").match(/<a [^>]*role="option"[^>]*>/)?.[0] ?? "";
  const className = row.match(/class="([^"]*)"/)?.[1] ?? "";

  assert.match(className, /\bdata-focused:bg-surface-secondary\b/);
  assert.doesNotMatch(className, /\btransition(-colors|-all)?\b(?!-transform)/);
});

test("the matched part of the title is semibold, on the original text", () => {
  const html = render("نقابدار");

  assert.match(html, /<span class="font-semibold">نقاب‌دار<\/span>/);
  assert.match(html, /class="[^"]*\btruncate\b/);
});

test("the price is the base price in Persian digits with the toman sign", () => {
  const html = render("کلاه");

  assert.match(html, /۱۰۹٬۰۰۰/);
  assert.match(html, /<span class="sr-only">تومان<\/span>/);
});

test("a sale shows its price with the normal price struck through", () => {
  const html = render("کلاه", { prices: { ...prices, basePrice: 109_000, discountPercent: 20, maximumPrice: 87_000, minimumPrice: 87_000 } });

  assert.match(html, /۸۷٬۰۰۰/);
  assert.match(html, /<del aria-hidden="false"[^>]*>.*۱۰۹٬۰۰۰<\/del>/);
});

test("a sold-out product says so", () => {
  assert.match(render("کلاه", { inStock: false }), /ناموجود/);
  assert.doesNotMatch(render("کلاه"), /ناموجود/);
});

test("keyboard focus adds an accent bar on the inline-start edge, with no transition", () => {
  const row = render("نقابدار").match(/<a [^>]*role="option"[^>]*>/)?.[0] ?? "";
  const className = row.match(/class="([^"]*)"/)?.[1] ?? "";

  assert.match(className, /\bbefore:inset-s-0\b/);
  assert.match(className, /\bbefore:w-0\.5\b/);
  assert.match(className, /\bbefore:bg-accent\b/);
  assert.match(className, /\bdata-focus-visible:before:block\b/);
  assert.doesNotMatch(className, /\bbefore:transition/);
});
