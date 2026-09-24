import assert from "node:assert/strict";
import test from "node:test";

import {
  allMobileCatalogCategoriesValue,
  clearMobileCatalogFiltersHref,
  mobileCatalogFormHref,
  mobileCatalogFilterSelectionCount,
} from "./_catalog-mobile-filter-summary";

test("counts active mobile filter sections and non-default sorting", () => {
  assert.equal(
    mobileCatalogFilterSelectionCount({
      category: "baseball-caps",
      maximumPrice: 900_000,
      minimumPrice: 500_000,
      sort: "price-asc",
      tags: ["cotton", "summer"],
    }),
    5,
  );

  assert.equal(
    mobileCatalogFilterSelectionCount({ sort: "newest", tags: [] }),
    0,
  );
});

test("clears mobile filters while preserving search and unrelated query values", () => {
  assert.equal(
    clearMobileCatalogFiltersHref(
      "/shop",
      "q=%DA%A9%D9%84%D8%A7%D9%87&promo=fall&category=baseball-caps&min=500000&max=900000&tag=cotton&tag=summer&sort=price-asc&page=2",
    ),
    "/shop?q=%DA%A9%D9%84%D8%A7%D9%87&promo=fall",
  );
});

test("omits the all-categories sentinel from a submitted mobile filter form", () => {
  assert.equal(
    mobileCatalogFormHref("/shop", [
      ["q", "کلاه"],
      ["category", allMobileCatalogCategoriesValue],
      ["sort", "newest"],
      ["page", "2"],
    ]),
    "/shop?q=%DA%A9%D9%84%D8%A7%D9%87&sort=newest",
  );
});
