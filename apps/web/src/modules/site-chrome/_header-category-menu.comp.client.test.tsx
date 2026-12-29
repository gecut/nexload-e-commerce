import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { HeaderCategoryMenu } from "./_header-category-menu.comp.client";

test("the category menu renders nothing without categories", () => {
  assert.equal(renderToStaticMarkup(<HeaderCategoryMenu categories={[]} pathname="/" />), "");
});

test("the category menu renders its trigger when categories exist", () => {
  const html = renderToStaticMarkup(
    <HeaderCategoryMenu categories={[{ id: 1, image: null, parentId: null, slug: "hats", title: "کلاه" }]} pathname="/" />,
  );

  assert.match(html, /<button[^>]*aria-expanded="false"[^>]*>/);
  assert.match(html, /دسته‌بندی‌ها/);
});

test("the category trigger keeps its label width beside the nav links", () => {
  const html = renderToStaticMarkup(
    <HeaderCategoryMenu categories={[{ id: 1, image: null, parentId: null, slug: "hats", title: "کلاه" }]} pathname="/" />,
  );
  const trigger = /<button[^>]*class="([^"]*)"/.exec(html)?.[1] ?? "";

  assert.match(trigger, /\bshrink-0\b/);
  assert.match(trigger, /\bwhitespace-nowrap\b/);
});
