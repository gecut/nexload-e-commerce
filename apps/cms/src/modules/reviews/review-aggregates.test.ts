import assert from "node:assert/strict";
import test from "node:test";

import { aggregateDelta, ratingSummary } from "./review-aggregates";

test("approving a pending review adds it to the aggregate", () => {
  assert.deepEqual(aggregateDelta("pending", "approved", 4), { count: 1, sum: 4, });
});

test("rejecting an approved review removes it from the aggregate", () => {
  assert.deepEqual(aggregateDelta("approved", "rejected", 4), { count: -1, sum: -4, });
});

test("approving an approved review changes nothing", () => {
  assert.deepEqual(aggregateDelta("approved", "approved", 4), { count: 0, sum: 0, });
});

test("a review created as approved adds it to the aggregate", () => {
  assert.deepEqual(aggregateDelta(null, "approved", 5), { count: 1, sum: 5, });
});

test("rejecting a pending review changes nothing", () => {
  assert.deepEqual(aggregateDelta("pending", "rejected", 3), { count: 0, sum: 0, });
});

test("a product without approved reviews has no rating summary", () => {
  assert.equal(ratingSummary(0, 0), null);
});

test("the rating summary rounds the average to one decimal", () => {
  assert.deepEqual(ratingSummary(3, 13), { average: 4.3, count: 3, });
});
