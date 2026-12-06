import assert from "node:assert/strict";
import test from "node:test";

import { cmsOperations } from "../cms/index";
import { apiContract } from "./api.contract";

const apiReviewsListInput = apiContract.reviews.list["~orpc"].inputSchema;
const cmsListForProductInput = cmsOperations.reviews.listForProduct.input;

test("the public reviews list defaults to the cms page size, so a request without pageSize reaches the cms valid", () => {
  assert.ok(apiReviewsListInput);
  const parsed = apiReviewsListInput.parse({ productId: 1, });

  assert.deepEqual(parsed, { page: 1, pageSize: 10, productId: 1, });
  assert.equal(cmsListForProductInput.safeParse(parsed).success, true);
});

test("the public reviews list rejects a page size the cms would reject", () => {
  assert.ok(apiReviewsListInput);
  assert.equal(apiReviewsListInput.safeParse({ pageSize: 20, productId: 1, }).success, true);
  assert.equal(apiReviewsListInput.safeParse({ pageSize: 21, productId: 1, }).success, false);
  assert.equal(apiReviewsListInput.safeParse({ pageSize: 100, productId: 1, }).success, false);
  assert.equal(cmsListForProductInput.safeParse({ pageSize: 21, productId: 1, }).success, false);
});

test("the public reviews list coerces query-string page values", () => {
  assert.ok(apiReviewsListInput);
  assert.deepEqual(
    apiReviewsListInput.parse({ page: "2", pageSize: "5", productId: 1, }),
    { page: 2, pageSize: 5, productId: 1, },
  );
});
