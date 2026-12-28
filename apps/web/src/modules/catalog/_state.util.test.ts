import assert from "node:assert/strict";
import test from "node:test";

import {
  catalogNavigation,
  readCatalogState,
  serializeCatalogState,
} from "./_state.util";

test("round trips repeated tags and explicit zero toman prices", () => {
  const state = readCatalogState(
    new URLSearchParams(
      "tag=red&tag=summer&min=0&max=900000&sort=price-asc&q=hat",
    ),
  );
  const encoded = serializeCatalogState(state);
  assert.deepEqual(new URLSearchParams(encoded).getAll("tag"), [
    "red",
    "summer",
  ]);
  assert.equal(new URLSearchParams(encoded).get("min"), "0");
  assert.deepEqual(readCatalogState(new URLSearchParams(encoded)), state);
});

test("round trips brands, stock, sale and the best-selling sort in the agreed URL form", () => {
  const search = "?brand=borsalino&brand=stetson&inStock=1&onSale=1&sort=best-selling";
  const state = readCatalogState(new URLSearchParams(search));

  assert.deepEqual(state.brand, ["borsalino", "stetson"]);
  assert.equal(state.inStock, true);
  assert.equal(state.onSale, true);
  assert.equal(state.sort, "best-selling");
  assert.equal(serializeCatalogState(state).split("&").sort().join("&"), search.split("&").sort().join("&"));
});

test("only 1 turns a flag on, and an absent flag leaves no parameter", () => {
  for (const search of ["inStock=0&onSale=true", "inStock=&onSale=yes", ""]) {
    const state = readCatalogState(new URLSearchParams(search));

    assert.equal(state.inStock, false);
    assert.equal(state.onSale, false);
    assert.equal(serializeCatalogState(state), "");
  }
});

test("more brands or tags than the contract takes are cut instead of failing the shop", () => {
  const many = Array.from({ length: 30 }, (_, index) => index);
  const state = readCatalogState(
    new URLSearchParams(many.flatMap((index) => [["brand", `b${index}`], ["tag", `t${index}`]])),
  );

  assert.equal(state.brand.length, 20);
  assert.equal(state.tag.length, 20);
});

test("rejects malformed numbers and sort, deduplicates tags", () => {
  const state = readCatalogState(
    new URLSearchParams("min=12oops&max=-1&page=1.5&sort=other&tag=a&tag=a"),
  );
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
  assert.equal(
    readCatalogState(new URLSearchParams("min=9007199254740992")).min,
    null,
  );
});

test("commits a price scope without overwriting query, sort, tags or unrelated params", () => {
  const result = catalogNavigation(
    "/shop",
    "q=hat&sort=price-desc&tag=red&page=4&utm_source=test",
    { type: "filters", patch: { min: 0, max: 1000 } },
  );
  const query = new URLSearchParams(result.search);
  assert.equal(query.get("q"), "hat");
  assert.equal(query.get("sort"), "price-desc");
  assert.equal(query.get("tag"), "red");
  assert.equal(query.get("utm_source"), "test");
  assert.equal(query.get("page"), null);
  assert.equal(query.get("min"), "0");
});

test("category changes navigate to /shop with category query and preserve other filters", () => {
  const result = catalogNavigation(
    "/shop/c/old",
    "category=wrong&q=hat&tag=red&min=0&page=3",
    { type: "filters", patch: { category: "new" } },
  );
  assert.equal(result.pathname, "/shop");
  const query = new URLSearchParams(result.search);
  assert.equal(query.get("category"), "new");
  assert.equal(query.get("page"), null);
  assert.equal(query.get("q"), "hat");
  assert.equal(query.get("min"), "0");
  assert.equal(
    catalogNavigation(result.pathname, result.search, {
      type: "filters",
      patch: { category: null },
    }).pathname,
    "/shop",
  );
});

test("legacy category pagination normalizes on first action", () => {
  const result = catalogNavigation("/shop/c/hats/page/8", "tag=red", {
    type: "sort",
    sort: "price-asc",
  });
  assert.equal(result.pathname, "/shop/c/hats");
  assert.equal(new URLSearchParams(result.search).get("page"), null);
});

test("reset clears all filters and navigates back to /shop", () => {
  const result = catalogNavigation(
    "/shop/c/hats",
    "category=wrong&q=x&min=0&tag=a&brand=b&inStock=1&onSale=1&sort=price-asc&page=2&utm_source=test",
    { type: "reset" },
  );
  assert.equal(result.pathname, "/shop");
  assert.equal(result.search, "?utm_source=test");
});

test("pagination preserves filters and writes only a valid page", () => {
  const result = catalogNavigation("/shop", "category=hats&tag=a&q=x", {
    type: "page",
    page: 3,
  });
  assert.equal(new URLSearchParams(result.search).get("page"), "3");
  assert.equal(new URLSearchParams(result.search).get("category"), "hats");
});

test("navigating with Persian category slug matches decoded and encoded paths", () => {
  const persianSlug = "کلاه-کپ-و-بیسبالی";
  const encodedSlug = encodeURIComponent(persianSlug);
  const result = catalogNavigation("/shop", "", {
    type: "filters",
    patch: { category: persianSlug },
  });
  assert.equal(result.pathname, "/shop");
  assert.equal(new URLSearchParams(result.search).get("category"), persianSlug);

  const fromEncoded = catalogNavigation(`/shop/c/${encodedSlug}`, "", {
    type: "filters",
    patch: { min: 1000 },
  });
  assert.equal(
    decodeURIComponent(fromEncoded.pathname),
    `/shop/c/${persianSlug}`,
  );
});

test("a quantity keeps the page, the filters and the route", () => {
  const result = catalogNavigation(
    "/shop/c/caps/page/2",
    "sort=price-asc&tag=red",
    { type: "quantity", quantity: 12 },
  );
  const query = new URLSearchParams(result.search);

  assert.equal(result.pathname, "/shop/c/caps/page/2");
  assert.equal(query.get("qty"), "12");
  assert.equal(query.get("sort"), "price-asc");
  assert.equal(query.get("tag"), "red");
});

test("filters and reset keep the quantity; one unit leaves the URL", () => {
  const filtered = catalogNavigation("/shop", "qty=6&page=3", {
    type: "filters",
    patch: { min: 10 },
  });
  assert.equal(new URLSearchParams(filtered.search).get("qty"), "6");
  const reset = catalogNavigation("/shop", "qty=6&tag=red", { type: "reset" });
  assert.equal(new URLSearchParams(reset.search).get("qty"), "6");
  assert.equal(new URLSearchParams(reset.search).get("tag"), null);
  const single = catalogNavigation("/shop", "qty=6", {
    type: "quantity",
    quantity: 1,
  });
  assert.equal(new URLSearchParams(single.search).get("qty"), null);
});

test("clamps a search longer than the catalog contract's 200 characters instead of failing the shop", () => {
  const long = "ک".repeat(250);
  const state = readCatalogState(new URLSearchParams({ q: long }));

  assert.equal(state.q, "ک".repeat(200));
});

test("clamps the search after trimming and never ends it on half of a surrogate pair", () => {
  assert.equal(
    readCatalogState(new URLSearchParams({ q: `   ${"a".repeat(205)}  ` })).q,
    "a".repeat(200),
  );
  assert.equal(
    readCatalogState(new URLSearchParams({ q: `${"a".repeat(199)}🧢` })).q,
    "a".repeat(199),
  );
});
