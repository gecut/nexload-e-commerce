import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { HeaderSearch } from "./_header-search.comp";

test("the header search is a GET form to /shop that submits before hydration", () => {
  const html = renderToStaticMarkup(<HeaderSearch />);
  const form = /<form[^>]*>/.exec(html)?.[0] ?? "";

  assert.match(form, /role="search"/);
  assert.match(form, /action="\/shop"/);
  assert.match(form, /method="get"/);
});

test("the header search has one field named q with the product search label", () => {
  const html = renderToStaticMarkup(<HeaderSearch />);
  const inputs = html.match(/<input[^>]*>/g) ?? [];

  assert.equal(inputs.length, 1);
  assert.match(inputs.join(""), /name="q"/);
  assert.match(html, /aria-label="جست‌وجوی محصول"/);
});

test("the header search has a submit button", () => {
  const html = renderToStaticMarkup(<HeaderSearch />);

  assert.match(html, /<button[^>]*type="submit"/);
});
