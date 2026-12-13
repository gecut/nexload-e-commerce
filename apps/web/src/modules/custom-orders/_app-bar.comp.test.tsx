import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CustomOrderAppBar } from "./_app-bar.comp";

test("the app bar names the page and links out to the home page", () => {
  const markup = renderToStaticMarkup(<CustomOrderAppBar />);

  assert.match(markup, /<h1[^>]*>سفارش اختصاصی کلاه<\/h1>/);
  assert.match(markup, /<a[^>]*href="\/"[^>]*aria-label="خروج از سفارش اختصاصی"|<a[^>]*aria-label="خروج از سفارش اختصاصی"[^>]*href="\/"/);
  assert.match(markup, /^<div class="[^"]*lg:hidden/);
});

test("the app bar clears the top safe area", () => {
  const markup = renderToStaticMarkup(<CustomOrderAppBar />);

  assert.match(markup, /^<div class="[^"]*app-bar-safe-padding/);
});
