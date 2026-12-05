import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { AwaitedCatalogFacets } from "./types";

import { CatalogCategoryField } from "./_catalog-category-field";

// Literal fixtures: track B has no CMS or seeded database.
const categories: AwaitedCatalogFacets["categories"] = [
  { description: null, id: 1, image: null, slug: "caps", title: "کلاه" },
  { description: null, id: 2, image: null, slug: "bags", title: "کیف" },
];

function radioInputs(html: string) {
  return html.match(/<input[^>]*type="radio"[^>]*>/g) ?? [];
}

test("the all-categories tile and each category tile render one native radio input", () => {
  const html = renderToStaticMarkup(
    <CatalogCategoryField categories={categories} category="bags" />,
  );
  const inputs = radioInputs(html);

  assert.equal(inputs.length, 3);
  for (const value of ["", "caps", "bags"]) {
    assert.ok(
      inputs.some((input) => input.includes(`value="${value}"`)),
      `category "${value}"`,
    );
  }
});
