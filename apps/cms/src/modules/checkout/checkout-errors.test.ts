import assert from "node:assert/strict";
import test from "node:test";

import { NotFound } from "payload";

import { classifyCheckoutError } from "./checkout-errors";

test("a checkout conflict code is classified as conflict", () => {
  assert.equal(classifyCheckoutError(new Error("EMPTY_CART")), "conflict");
});

test("an address of another customer is classified as forbidden", () => {
  assert.equal(classifyCheckoutError(new Error("ADDRESS_OWNER_MISMATCH")), "forbidden");
});

test("a Payload NotFound is classified as not-found", () => {
  assert.equal(classifyCheckoutError(new NotFound()), "not-found");
});

test("any other error is classified as unknown", () => {
  assert.equal(classifyCheckoutError(new Error("boom")), "unknown");
});
