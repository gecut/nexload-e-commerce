import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { checkedRadioValues, radioInputs } from "@/shared/testing/radio-inputs";

import type { AwaitedCatalogFacets } from "./types";

import { CatalogCategoryField } from "./_catalog-category-field";

// Literal fixtures: track B has no CMS or seeded database.
const categories: AwaitedCatalogFacets["categories"] = [
  { description: null, id: 1, image: null, slug: "caps", title: "کلاه" },
  { description: null, id: 2, image: null, slug: "bags", title: "کیف" },
];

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

test("the current category is the one checked radio input", () => {
  const html = renderToStaticMarkup(
    <CatalogCategoryField categories={categories} category="bags" />,
  );

  assert.deepEqual(checkedRadioValues(html), ["bags"]);
});

test("a pending update keeps the radios focusable: the group turns read-only, not disabled", () => {
  const html = renderToStaticMarkup(
    <CatalogCategoryField categories={categories} category="bags" disabled />,
  );

  assert.match(
    html,
    /role="radiogroup"[^>]*aria-readonly="true"|aria-readonly="true"[^>]*role="radiogroup"/,
  );
  for (const input of radioInputs(html))
    assert.doesNotMatch(input, /\sdisabled(="")?[\s/>]/);
});
