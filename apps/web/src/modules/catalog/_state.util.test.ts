import assert from "node:assert/strict";
import test from "node:test";

import {
  catalogHref,
  nextCatalogState,
  readCatalogAddress,
  readCatalogState,
  serializeCatalogState,
  wholeShop,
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

const go = (search: string, action: Parameters<typeof nextCatalogState>[1]) =>
  catalogHref(nextCatalogState(readCatalogState(new URLSearchParams(search)), action));

test("the whole shop and a category have addresses of their own, page by page", () => {
  assert.equal(catalogHref(wholeShop()), "/shop");
  assert.equal(catalogHref(wholeShop({ page: 3 })), "/shop/page/3");
  assert.equal(catalogHref(wholeShop({ category: "hats" })), "/shop/c/hats");
  assert.equal(catalogHref(wholeShop({ category: "hats", page: 2 })), "/shop/c/hats/page/2");
});

test("a Persian category slug is encoded once in the address", () => {
  assert.equal(catalogHref(wholeShop({ category: "کلاه" })), `/shop/c/${encodeURIComponent("کلاه")}`);
  assert.equal(new URLSearchParams(go("category=کلاه", { type: "sort", sort: "price-asc" }).split("?")[1]).get("category"), "کلاه");
});

test("every other view is a result, with all its filters", () => {
  const href = go("category=hats&q=hat&sort=price-desc&tag=red&page=4", { type: "filters", patch: { min: 0, max: 1000 } });
  const [path, search] = href.split("?");
  const query = new URLSearchParams(search);

  assert.equal(path, "/shop/results");
  assert.deepEqual(
    [query.get("category"), query.get("q"), query.get("sort"), query.get("tag"), query.get("min"), query.get("max"), query.get("page")],
    ["hats", "hat", "price-desc", "red", "0", "1000", null],
  );
});

test("taking the last filter off leads back to the place it narrowed", () => {
  assert.equal(go("category=hats&tag=red&page=2", { type: "filters", patch: { tag: [] } }), "/shop/c/hats");
  assert.equal(go("inStock=1", { type: "filters", patch: { inStock: false } }), "/shop");
  assert.equal(go("q=hat", { type: "search", query: "" }), "/shop");
});

test("another category keeps the filters, and without filters it is the page of the category", () => {
  assert.equal(go("category=hats", { type: "filters", patch: { category: "bags" } }), "/shop/c/bags");
  assert.equal(go("category=hats&min=5", { type: "filters", patch: { category: "bags" } }), "/shop/results?category=bags&min=5");
  assert.equal(go("category=hats", { type: "filters", patch: { category: null } }), "/shop");
});

test("reset clears every filter and the category", () => {
  assert.equal(go("category=hats&q=x&min=0&tag=a&brand=b&inStock=1&onSale=1&sort=price-asc&page=2", { type: "reset" }), "/shop");
});

test("a page number keeps the filters; an unsafe one is the first page", () => {
  assert.equal(go("tag=a", { type: "page", page: 3 }), "/shop/results?tag=a&page=3");
  assert.equal(go("category=hats", { type: "page", page: 3 }), "/shop/c/hats/page/3");
  assert.equal(go("category=hats&page=3", { type: "page", page: Number.NaN }), "/shop/c/hats");
});

test("a quantity keeps the page and the filters, and stays after a filter and after a reset", () => {
  assert.equal(go("category=caps&page=2", { type: "quantity", quantity: 12 }), "/shop/results?category=caps&page=2&qty=12");
  assert.equal(go("qty=6&page=3", { type: "filters", patch: { min: 10 } }), "/shop/results?min=10&qty=6");
  assert.equal(go("qty=6&tag=red", { type: "reset" }), "/shop/results?qty=6");
  assert.equal(go("qty=6", { type: "quantity", quantity: 1 }), "/shop");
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

test("the state of an address is the one that made it", () => {
  for (const search of ["", "page=3", "category=کلاه", "category=hats&page=2", "category=hats&tag=a&tag=b&min=0&page=2", "q=hat&sort=price-asc"]) {
    const state = readCatalogState(new URLSearchParams(search));
    const [pathname = "", query] = catalogHref(state).split("?");

    assert.deepEqual(readCatalogAddress(pathname, new URLSearchParams(query)), state, search);
  }
  assert.deepEqual(readCatalogAddress("/shop/felt-hat", new URLSearchParams()), wholeShop());
});

test("a press that changes nothing keeps the page", () => {
  const search = "q=hat&sort=price-asc&brand=nex&page=3";

  assert.equal(go(search, { sort: "price-asc", type: "sort" }), catalogHref(readCatalogState(new URLSearchParams(search))));
  assert.equal(go(search, { patch: { brand: ["nex"] }, type: "filters" }), catalogHref(readCatalogState(new URLSearchParams(search))));
  assert.equal(go(search, { query: " hat ", type: "search" }), catalogHref(readCatalogState(new URLSearchParams(search))));
  assert.doesNotMatch(go(search, { sort: "newest", type: "sort" }), /page=/);
});
