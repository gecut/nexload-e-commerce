import assert from "node:assert/strict";
import test from "node:test";

import { catalogApiContract } from "./api.contract";
import { catalogCmsContract } from "./cms.contract";

const listingInput = catalogApiContract.listing["~orpc"].inputSchema;

test("the listing reads its filters from the text of a query string", () => {
  assert.ok(listingInput);
  const parsed = listingInput.parse({
    brands: ["brand"],
    inStock: "true",
    maximumPrice: "500000",
    onSale: "false",
    sort: "best-selling",
  });

  assert.deepEqual(parsed, {
    brands: ["brand"],
    inStock: true,
    maximumPrice: 500_000,
    onSale: false,
    page: 1,
    pageSize: 24,
    sort: "best-selling",
    tags: [],
  });
  assert.equal(catalogCmsContract.listStorefrontProducts.input.safeParse(parsed).success, true);
});

test("a listing without filters asks for every product", () => {
  assert.ok(listingInput);
  const { brands, inStock, onSale, } = listingInput.parse({});

  assert.deepEqual({ brands, inStock, onSale, }, { brands: [], inStock: false, onSale: false, });
});
