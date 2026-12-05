import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { HeaderCategoryMenu } from "./_header-category-menu";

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
