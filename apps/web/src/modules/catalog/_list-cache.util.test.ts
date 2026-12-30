import assert from "node:assert/strict";
import test from "node:test";

import { isSharedView, listTags } from "./_list-cache.util";
import { readCatalogState } from "./_state.util";

const known = { brands: [{ slug: "b" }], tags: [{ slug: "t" }] };
const shared = (search: string) => isSharedView(readCatalogState(new URLSearchParams(search)), known);

test("the views that visitors share are cached", () => {
  for (const search of ["", "page=20", "category=hats", "sort=price-asc&inStock=1", "brand=b", "tag=t&onSale=1"]) {
    assert.equal(shared(search), true, search);
  }
});

test("a view with free input is never a cache key", () => {
  for (const search of ["q=hat", "min=0", "max=900", "page=21", "brand=b&tag=t", "brand=made-up", "tag=made-up"]) {
    assert.equal(shared(search), false, search);
  }
});

test("a list carries a tag for each reason that can change it", () => {
  assert.deepEqual(listTags({}), []);
  assert.deepEqual(listTags({ sort: "price-desc" }), ["product-prices"]);
  assert.deepEqual(listTags({ inStock: true }), ["product-stock"]);
  assert.deepEqual(listTags({ onSale: true }), ["product-prices", "product-stock"]);
  assert.deepEqual(listTags({ sort: "best-selling" }), ["product-sales"]);
});
