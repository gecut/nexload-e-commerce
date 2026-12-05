import assert from "node:assert/strict";
import test from "node:test";

import { NotFound } from "payload";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";

import { StockError } from "../catalog/stock-errors";
import { classifyCheckoutError, previewOperationError } from "./checkout-errors";

// An unknown preview error is logged at error level; keep the test output quiet.
process.env.LOG_LEVEL ??= "fatal";

const definitions = {
  CONFLICT: { message: "conflict", status: 409, },
  FORBIDDEN: { message: "forbidden", status: 403, },
  NOT_FOUND: { message: "not found", status: 404, },
} as const;

function factory(code: keyof typeof definitions) {
  return (options?: { cause?: unknown }) => new CMSOperationError({
    cause: options?.cause,
    code,
    defined: true,
    message: definitions[code].message,
    status: definitions[code].status,
  });
}

const errors = {
  CONFLICT: factory("CONFLICT"),
  FORBIDDEN: factory("FORBIDDEN"),
  NOT_FOUND: factory("NOT_FOUND"),
};

test("a checkout conflict code is classified as conflict", () => {
  assert.equal(classifyCheckoutError(new Error("EMPTY_CART")), "conflict");
});

test("an unavailable shipping method is classified as conflict", () => {
  assert.equal(classifyCheckoutError(new Error("SHIPPING_METHOD_UNAVAILABLE")), "conflict");
});

test("a stock error is classified as conflict", () => {
  assert.equal(classifyCheckoutError(new StockError("INSUFFICIENT_STOCK")), "conflict");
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

test("preview maps an unknown error to a CONFLICT that keeps the cause", () => {
  const cause = new Error("boom");
  const mapped = previewOperationError(errors, cause, Date.now());

  assert.ok(mapped instanceof CMSOperationError);
  assert.equal(mapped.code, "CONFLICT");
  assert.equal(mapped.cause, cause);
});

test("preview maps a conflict code to CONFLICT", () => {
  const mapped = previewOperationError(errors, new Error("EMPTY_CART"), Date.now());

  assert.ok(mapped instanceof CMSOperationError);
  assert.equal(mapped.code, "CONFLICT");
});

test("preview maps an address of another customer to FORBIDDEN", () => {
  const mapped = previewOperationError(errors, new Error("ADDRESS_OWNER_MISMATCH"), Date.now());

  assert.ok(mapped instanceof CMSOperationError);
  assert.equal(mapped.code, "FORBIDDEN");
});

test("preview maps a Payload NotFound to NOT_FOUND", () => {
  const mapped = previewOperationError(errors, new NotFound(), Date.now());

  assert.ok(mapped instanceof CMSOperationError);
  assert.equal(mapped.code, "NOT_FOUND");
});

test("preview re-throws a typed operation error unchanged", () => {
  const typed = errors.FORBIDDEN();

  assert.equal(previewOperationError(errors, typed, Date.now()), typed);
});
