import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { DesktopSearch } from "./desktop-search.comp.client";

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};

function render() {
  return renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <DesktopSearch categories={[{ id: 1, image: null, slug: "caps", title: "کپ" }]} />
    </AppRouterContext.Provider>,
  );
}

test("DesktopSearch renders a GET form to /shop/results with an input named q", () => {
  const html = render();
  const form = /<form[^>]*>/.exec(html)?.[0] ?? "";
  const inputs = html.match(/<input[^>]*>/g) ?? [];

  assert.match(form, /role="search"/);
  assert.match(form, /action="\/shop\/results"/);
  assert.match(form, /method="get"/);
  assert.equal(inputs.length, 1);
  assert.match(inputs.join(""), /name="q"/);
});

test("the field is a collapsed combobox with the product search label and placeholder", () => {
  const input = /<input[^>]*>/.exec(render())?.[0] ?? "";

  assert.match(input, /role="combobox"/);
  assert.match(input, /aria-expanded="false"/);
  assert.match(input, /aria-label="جست‌وجو در محصولات"/);
  assert.match(input, /placeholder="جست‌وجو در محصولات"/);
});

test("the polite live region exists before anything is typed", () => {
  assert.match(render(), /<p [^>]*aria-live="polite"[^>]*><\/p>/);
});
