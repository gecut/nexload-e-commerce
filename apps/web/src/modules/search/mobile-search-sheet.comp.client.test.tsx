import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { OverlayProvider } from "@/shared/ui";

import { MobileSearchSheet } from "./mobile-search-sheet.comp.client";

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
      <OverlayProvider>
        <MobileSearchSheet
          categories={[{ id: 1, image: null, slug: "caps", title: "کپ" }]}
          pathname="/"
        />
      </OverlayProvider>
    </AppRouterContext.Provider>,
  );
}

test("sheet stays mounted while closed and is aria-hidden", () => {
  const html = render();
  const sheet = /<div[^>]*data-search-sheet=""[^>]*>/.exec(html)?.[0] ?? "";
  const input = /<input[^>]*>/.exec(html.slice(html.indexOf(sheet)))?.[0] ?? "";

  assert.notEqual(sheet, "");
  assert.match(sheet, /aria-hidden="true"/);
  assert.doesNotMatch(html, /\binert\b/);
  // Mounted and focusable by script, but out of the Tab order while closed.
  assert.match(input, /name="q"/);
  assert.match(input, /tabindex="-1"/i);
  assert.match(input, /enterkeyhint="search"/i);
  assert.match(input, /inputmode="search"/i);
  assert.match(input, /autocomplete="off"/i);
});

test("the closed sheet holds only its top row: no body controls to reach", () => {
  const html = render();
  const sheet = html.slice(html.indexOf("data-search-sheet"));

  assert.doesNotMatch(sheet, /href="\/shop\/c\/caps"/);
  assert.match(html, /<p [^>]*aria-live="polite"[^>]*><\/p>/);
});
