import assert from "node:assert/strict";
import test from "node:test";

import { clampQuantity, parseQuantityInput } from "./_quantity";

test("clampQuantity raises a value below the minimum to the minimum", () => {
  assert.equal(clampQuantity(0, 1, 10), 1);
});

test("clampQuantity lowers a value above the maximum to the maximum", () => {
  assert.equal(clampQuantity(11, 1, 10), 10);
});

test("clampQuantity keeps any value above the minimum when there is no maximum", () => {
  assert.equal(clampQuantity(5, 1, null), 5);
});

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
