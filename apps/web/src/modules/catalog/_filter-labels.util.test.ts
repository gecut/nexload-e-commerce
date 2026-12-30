import assert from "node:assert/strict";
import test from "node:test";

import { activeFilters } from "./_filter-labels.util";
import { nextCatalogState, readCatalogState } from "./_state.util";

const facets = {
  brands: [{ count: 12, slug: "borsalino", title: "بورسالینو" }],
  categories: [],
  tags: [],
};

const labelsOf = (search: string) =>
  activeFilters(readCatalogState(new URLSearchParams(search)), facets).map((filter) => filter.label);

test("an unfiltered shop has no active filter, whatever its sort", () => {
  assert.deepEqual(labelsOf("sort=best-selling&page=2"), []);
});

test("each filter gets a name; a brand of an old link keeps its slug, so it can still be taken off", () => {
  assert.deepEqual(labelsOf("brand=borsalino&brand=gone&inStock=1&onSale=1&min=100000"), [
    "بورسالینو",
    "gone",
    "فقط موجودها",
    "فقط حراج‌ها",
    "از ۱۰۰٬۰۰۰ تومان",
  ]);
});

test("taking one filter off keeps the others", () => {
  const search = "brand=borsalino&brand=gone&inStock=1&onSale=1&tag=wool";
  const after = (key: string) => {
    const filter = activeFilters(readCatalogState(new URLSearchParams(search)), facets).find((item) => item.key === key);

    assert.ok(filter);

    return nextCatalogState(readCatalogState(new URLSearchParams(search)), filter.remove);
  };

  const before = readCatalogState(new URLSearchParams(search));

  assert.deepEqual(after("brand:gone"), { ...before, brand: ["borsalino"] });
  assert.deepEqual(after("onSale"), { ...before, onSale: false });
});
