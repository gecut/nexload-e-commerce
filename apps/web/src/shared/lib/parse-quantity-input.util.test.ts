import assert from "node:assert/strict";
import test from "node:test";

import { parseQuantityInput } from "./parse-quantity-input.util";

test("parseQuantityInput reads Persian and Arabic-Indic digits", () => {
  assert.equal(parseQuantityInput("۱۲"), 12);
  assert.equal(parseQuantityInput("١٢"), 12);
});

test("parseQuantityInput reads a Persian grouped number", () => {
  assert.equal(parseQuantityInput("۱٬۲۰۰"), 1200);
});

test("parseQuantityInput rejects text that is not a non-negative whole number", () => {
  assert.equal(parseQuantityInput("1.5"), null);
  assert.equal(parseQuantityInput("-3"), null);
  assert.equal(parseQuantityInput(""), null);
  assert.equal(parseQuantityInput("abc"), null);
});
