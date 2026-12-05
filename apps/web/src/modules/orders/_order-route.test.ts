import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

import { isNotFoundError, parseOrderId } from "./_order-route";

test("parseOrderId accepts a positive integer path segment", () => {
  assert.equal(parseOrderId("42"), 42);
});

test("parseOrderId rejects zero, negatives, decimals, signs and non-digits", () => {
  for (const raw of ["0", "-3", "1.5", "+4", "12abc", "", " 7", "1e3", "99999999999999999999"]) {
    assert.equal(parseOrderId(raw), null, raw);
  }
});

test("isNotFoundError is true only for an ORPCError with code NOT_FOUND", () => {
  assert.equal(isNotFoundError(new ORPCError("NOT_FOUND")), true);
  assert.equal(isNotFoundError(new ORPCError("INTERNAL_SERVER_ERROR")), false);
  assert.equal(isNotFoundError(new Error("NOT_FOUND")), false);
});
