import assert from "node:assert/strict";
import test from "node:test";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";

import { classifyStockError, StockError, stockOperationError } from "./stock-errors";

function conflict(options?: { cause?: unknown }) {
  return new CMSOperationError({
    cause: options?.cause,
    code: "CONFLICT",
    defined: true,
    message: "conflict",
    status: 409,
  });
}

test("a StockError keeps its code as the message", () => {
  assert.equal(new StockError("INSUFFICIENT_STOCK").message, "INSUFFICIENT_STOCK");
});

test("an insufficient stock error is classified as conflict", () => {
  assert.equal(classifyStockError(new StockError("INSUFFICIENT_STOCK")), "conflict");
});

test("an already released stock error is classified as conflict", () => {
  assert.equal(classifyStockError(new StockError("STOCK_ALREADY_RELEASED")), "conflict");
});

test("an error that is not a StockError is not classified", () => {
  assert.equal(classifyStockError(new Error("INSUFFICIENT_STOCK")), null);
});

test("a stock error maps to CONFLICT that keeps the cause", () => {
  const cause = new StockError("STOCK_ALREADY_RELEASED");
  const mapped = stockOperationError({ CONFLICT: conflict }, cause);

  assert.ok(mapped instanceof CMSOperationError);
  assert.equal(mapped.code, "CONFLICT");
  assert.equal(mapped.cause, cause);
});

test("an error that is not a stock error is returned unchanged", () => {
  const other = new Error("boom");

  assert.equal(stockOperationError({ CONFLICT: conflict }, other), other);
});
