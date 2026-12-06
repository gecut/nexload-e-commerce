import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { HeaderCategoryMenu } from "./_header-category-menu.comp";

test("the category menu renders nothing without categories", () => {
  assert.equal(renderToStaticMarkup(<HeaderCategoryMenu categories={[]} />), "");
});

test("the category menu renders its trigger when categories exist", () => {
  const html = renderToStaticMarkup(
    <HeaderCategoryMenu categories={[{ id: 1, slug: "hats", title: "کلاه" }]} />,
  );

  assert.match(html, /<button[^>]*aria-haspopup="true"[^>]*>/);
  assert.match(html, /دسته‌بندی‌ها/);
});

test("the category trigger keeps its label width beside the nav links", () => {
  const html = renderToStaticMarkup(
    <HeaderCategoryMenu categories={[{ id: 1, slug: "hats", title: "کلاه" }]} />,
  );
  const trigger = /<button[^>]*class="([^"]*)"/.exec(html)?.[1] ?? "";

  assert.match(trigger, /\binline-auto\b/);
  assert.match(trigger, /\bshrink-0\b/);
  assert.match(trigger, /\bwhitespace-nowrap\b/);
});
