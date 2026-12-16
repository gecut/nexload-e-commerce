import assert from "node:assert/strict";
import test from "node:test";

import { catalogCmsContract } from "./cms.contract";

const output = catalogCmsContract.listStorefrontProducts.output;
const page = { items: [], page: 1, pageSize: 24, totalItems: 0, totalPages: 0 };

test("listStorefrontProducts output accepts null facets", () => {
  assert.equal(output.safeParse({ ...page, facets: null }).success, true);
});

test("listStorefrontProducts output accepts facet counts", () => {
  assert.equal(output.safeParse({ ...page, facets: { categories: { caps: 3 }, tags: {} } }).success, true);
});

test("listStorefrontProducts output requires the facets key", () => {
  assert.equal(output.safeParse(page).success, false);
});
