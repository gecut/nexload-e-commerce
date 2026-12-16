import assert from "node:assert/strict";
import test from "node:test";

import { storefrontFacetsSchema } from "./projection.schema";

test("storefront facets reject a negative count", () => {
  assert.equal(storefrontFacetsSchema.safeParse({ categories: { caps: -1 }, tags: {} }).success, false);
});

test("storefront facets reject a non-integer count", () => {
  assert.equal(storefrontFacetsSchema.safeParse({ categories: {}, tags: { new: 1.5 } }).success, false);
});
