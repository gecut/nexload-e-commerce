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

type CmsNode = { errors?: Record<string, { status: number }>; output?: unknown };

/** The status of every error code that some CMS operation declares. */
function cmsErrorStatuses(node: object, into = new Map<string, number>()) {
  for (const child of Object.values(node) as (CmsNode & object)[]) {
    if (child.output === undefined) cmsErrorStatuses(child, into);
    else for (const [code, { status, }] of Object.entries(child.errors ?? {})) into.set(code, status);
  }

  return into;
}

test("the API declares every error code of the CMS, so none of them reaches the customer as an unknown failure", () => {
  const declared = Object.keys(apiContract.orders.detail["~orpc"].errorMap);

  assert.deepEqual([...cmsErrorStatuses(cmsOperations).keys()].filter((code) => !declared.includes(code)), []);
});

test("an error code that HTTP does not know carries its own status, on the CMS and on the API", () => {
  const { errorMap, } = apiContract.orders.detail["~orpc"];
  const statuses = cmsErrorStatuses(cmsOperations);

  for (const code of ["PHONE_IN_USE", "PRICE_CHANGED", "RATE_LIMITED", "WRONG_CODE", "WRONG_PROOF"] as const) {
    assert.equal(errorMap[code].status, statuses.get(code), code);
    assert.notEqual(statuses.get(code), 401, "401 signs the customer out");
  }
});
