import assert from "node:assert/strict";
import test from "node:test";

import {
  isCustomOrderColor,
  isCustomOrderMaterial,
  isCustomOrderPlacement,
  readCustomOrderQuantityField,
} from "./_form-values.util";

test("readCustomOrderQuantityField reads a whole number in Persian or Latin digits", () => {
  assert.equal(readCustomOrderQuantityField("۱۲۰"), 120);
  assert.equal(readCustomOrderQuantityField("75"), 75);
});

test("readCustomOrderQuantityField rejects a fraction or a negative number", () => {
  assert.equal(readCustomOrderQuantityField("1.5"), null);
  assert.equal(readCustomOrderQuantityField("-3"), null);
  assert.equal(readCustomOrderQuantityField("abc"), null);
});

test("readCustomOrderQuantityField reads a cleared field as zero", () => {
  assert.equal(readCustomOrderQuantityField(""), 0);
  assert.equal(readCustomOrderQuantityField("  "), 0);
});

test("the option guards accept only the listed ids", () => {
  assert.equal(isCustomOrderMaterial("کتان سبک"), true);
  assert.equal(isCustomOrderMaterial("چرم"), false);
  assert.equal(isCustomOrderColor("navy"), true);
  assert.equal(isCustomOrderColor("red"), false);
  assert.equal(isCustomOrderPlacement("side"), true);
  assert.equal(isCustomOrderPlacement("back"), false);
});
