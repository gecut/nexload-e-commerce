import assert from "node:assert/strict";
import test from "node:test";

import type { ListStorefrontProductsInput } from "./product-query.util";

import { quoteFilterValue, toProductSearchRequest } from "./product-query.util";

const base: ListStorefrontProductsInput = {
  brands: [],
  inStock: false,
  onSale: false,
  page: 1,
  pageSize: 12,
  sort: "newest",
  tags: [],
};

test("blank query gives null", () => {
  assert.equal(toProductSearchRequest({ ...base, query: "  ", }), null);
  assert.equal(toProductSearchRequest(base), null);
});

test("Arabic letters normalize like Persian ones", () => {
  assert.equal(
    toProductSearchRequest({ ...base, query: "كلاه", })?.text,
    toProductSearchRequest({ ...base, query: "کلاه", })?.text,
  );
});

test("text keeps the first 8 tokens", () => {
  const request = toProductSearchRequest({ ...base, query: "a b c d e f g h i j", });

  assert.equal(request?.text.split(" ").length, 8);
});

test("each tag is its own filter entry", () => {
  const request = toProductSearchRequest({ ...base, query: "x", tags: ["a", "b"], });

  assert.deepEqual(request?.filter, ['tagSlugs = "a"', 'tagSlugs = "b"']);
});

test("category slug is quoted and escaped", () => {
  const request = toProductSearchRequest({ ...base, category: 'ca"p\\s', query: "x", });

  assert.deepEqual(request?.filter, ['categorySlugs = "ca\\"p\\\\s"']);
  assert.equal(quoteFilterValue('ca"p\\s'), '"ca\\"p\\\\s"');
});

test("one of the brands is enough, and stock and sale are filters of their own", () => {
  assert.deepEqual(
    toProductSearchRequest({ ...base, brands: ["nex", 'b"x'], inStock: true, onSale: true, query: "x", })?.filter,
    ['brandSlug IN ["nex", "b\\"x"]', "inStock = true", "onSale = true"],
  );
});

test("price bounds", () => {
  assert.deepEqual(toProductSearchRequest({ ...base, minimumPrice: 100, query: "x", })?.filter, ["prices >= 100"]);
  assert.deepEqual(toProductSearchRequest({ ...base, maximumPrice: 300, query: "x", })?.filter, ["prices <= 300"]);
  assert.deepEqual(
    toProductSearchRequest({ ...base, maximumPrice: 300, minimumPrice: 100, query: "x", })?.filter,
    ["prices 100 TO 300"],
  );
});

test("sort and paging map to the index request", () => {
  assert.deepEqual(toProductSearchRequest({ ...base, query: "x", })?.sort, []);
  assert.deepEqual(toProductSearchRequest({ ...base, query: "x", sort: "price-asc", })?.sort, ["minPrice:asc"]);
  assert.deepEqual(toProductSearchRequest({ ...base, page: 2, query: "x", sort: "price-desc", })?.sort, ["minPrice:desc"]);
  // Equal numbers go to the newest product.
  assert.deepEqual(
    toProductSearchRequest({ ...base, query: "x", sort: "best-selling", })?.sort,
    ["salesScore:desc", "createdAt:desc"],
  );
  assert.equal(toProductSearchRequest({ ...base, page: 2, query: "x", })?.page, 2);
});
