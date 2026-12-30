import assert from "node:assert/strict";
import test from "node:test";

import { apiContract } from "@repo/contracts/api";

import { reviewBounds, reviewRatings } from "./_bounds.constants";

const accepts = (change: Record<string, unknown>) =>
  apiContract.reviews.submit["~orpc"].inputSchema?.safeParse({ body: "خوب", productId: 1, rating: 5, ...change }).success;

test("the longest title and text of a review are the ones of the contract", () => {
  assert.deepEqual(reviewBounds, { body: { maxLength: 4000, minLength: 3 }, title: { maxLength: 120 } });
  assert.deepEqual([4000, 4001].map((length) => accepts({ body: "a".repeat(length) })), [true, false]);
  assert.deepEqual([120, 121].map((length) => accepts({ title: "a".repeat(length) })), [true, false]);
});

test("the ratings are the ones of the contract", () => {
  assert.deepEqual(reviewRatings, [1, 2, 3, 4, 5]);
  assert.deepEqual([0, 1, 5, 6, 4.5].map((rating) => accepts({ rating })), [false, true, true, false, false]);
});
