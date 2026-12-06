import assert from "node:assert/strict";
import test from "node:test";

import { catalogNavigation, readCatalogState, serializeCatalogState } from "./_catalog-state";

test("round trips repeated tags and explicit zero toman prices", () => {
  const state = readCatalogState(new URLSearchParams("tag=red&tag=summer&min=0&max=900000&sort=price-asc&q=hat"));
  const encoded = serializeCatalogState(state);
  assert.deepEqual(new URLSearchParams(encoded).getAll("tag"), ["red", "summer"]);
  assert.equal(new URLSearchParams(encoded).get("min"), "0");
  assert.deepEqual(readCatalogState(new URLSearchParams(encoded)), state);
});

test("rejects malformed numbers and sort, deduplicates tags", () => {
  const state = readCatalogState(new URLSearchParams("min=12oops&max=-1&page=1.5&sort=other&tag=a&tag=a"));
  assert.equal(state.min, null);
  assert.equal(state.max, null);
  assert.equal(state.page, 1);
  assert.equal(state.sort, "newest");
  assert.deepEqual(state.tag, ["a"]);
});

test("does not accept inverted ranges or unsafe prices", () => {
  const inverted = readCatalogState(new URLSearchParams("min=200&max=100"));
  assert.equal(inverted.min, null);
  assert.equal(inverted.max, null);
  assert.equal(readCatalogState(new URLSearchParams("min=9007199254740992")).min, null);
});

test("commits a price scope without overwriting query, sort, tags or unrelated params", () => {
  const result = catalogNavigation("/shop", "q=hat&sort=price-desc&tag=red&page=4&utm_source=test", { type: "filters", patch: { min: 0, max: 1000 } });
  const query = new URLSearchParams(result.search);
  assert.equal(query.get("q"), "hat");
  assert.equal(query.get("sort"), "price-desc");
  assert.equal(query.get("tag"), "red");
  assert.equal(query.get("utm_source"), "test");
  assert.equal(query.get("page"), null);
  assert.equal(query.get("min"), "0");
});

test("category changes navigate to /shop with category query and preserve other filters", () => {
  const result = catalogNavigation("/shop/c/old", "category=wrong&q=hat&tag=red&min=0&page=3", { type: "filters", patch: { category: "new" } });
  assert.equal(result.pathname, "/shop");
  const query = new URLSearchParams(result.search);
  assert.equal(query.get("category"), "new");
  assert.equal(query.get("page"), null);
  assert.equal(query.get("q"), "hat");
  assert.equal(query.get("min"), "0");
  assert.equal(catalogNavigation(result.pathname, result.search, { type: "filters", patch: { category: null } }).pathname, "/shop");
});

test("legacy category pagination normalizes on first action", () => {
  const result = catalogNavigation("/shop/c/hats/page/8", "tag=red", { type: "sort", sort: "price-asc" });
  assert.equal(result.pathname, "/shop/c/hats");
  assert.equal(new URLSearchParams(result.search).get("page"), null);
});

test("reset clears all filters and navigates back to /shop", () => {
  const result = catalogNavigation("/shop/c/hats", "category=wrong&q=x&min=0&tag=a&sort=price-asc&page=2&utm_source=test", { type: "reset" });
  assert.equal(result.pathname, "/shop");
  assert.equal(result.search, "?utm_source=test");
});

test("pagination preserves filters and writes only a valid page", () => {
  const result = catalogNavigation("/shop", "category=hats&tag=a&q=x", { type: "page", page: 3 });
  assert.equal(new URLSearchParams(result.search).get("page"), "3");
  assert.equal(new URLSearchParams(result.search).get("category"), "hats");
});

test("navigating with Persian category slug matches decoded and encoded paths", () => {
  const persianSlug = "کلاه-کپ-و-بیسبالی";
  const encodedSlug = encodeURIComponent(persianSlug);
  const result = catalogNavigation("/shop", "", { type: "filters", patch: { category: persianSlug } });
  assert.equal(result.pathname, "/shop");
  assert.equal(new URLSearchParams(result.search).get("category"), persianSlug);

  const fromEncoded = catalogNavigation(`/shop/c/${encodedSlug}`, "", { type: "filters", patch: { min: 1000 } });
  assert.equal(decodeURIComponent(fromEncoded.pathname), `/shop/c/${persianSlug}`);
});
