import assert from "node:assert/strict";
import test from "node:test";

import {
  isColor,
  isMaterial,
  isPlacement,
  readQuantityField,
} from "./_form-values";

test("readQuantityField reads a whole number in Persian or Latin digits", () => {
  assert.equal(readQuantityField("۱۲۰"), 120);
  assert.equal(readQuantityField("75"), 75);
});

test("readQuantityField rejects a fraction or a negative number", () => {
  assert.equal(readQuantityField("1.5"), null);
  assert.equal(readQuantityField("-3"), null);
  assert.equal(readQuantityField("abc"), null);
});

test("readQuantityField reads a cleared field as zero", () => {
  assert.equal(readQuantityField(""), 0);
  assert.equal(readQuantityField("  "), 0);
});

test("the option guards accept only the listed ids", () => {
  assert.equal(isMaterial("کتان سبک"), true);
  assert.equal(isMaterial("چرم"), false);
  assert.equal(isColor("navy"), true);
  assert.equal(isColor("red"), false);
  assert.equal(isPlacement("side"), true);
  assert.equal(isPlacement("back"), false);
});
