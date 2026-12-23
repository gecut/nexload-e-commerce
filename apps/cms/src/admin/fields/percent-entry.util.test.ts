import assert from "node:assert/strict";
import test from "node:test";

import {
  basisPointsToPercentText,
  percentRangeText,
  percentToBasisPoints,
  UNREADABLE_PERCENT,
} from "./percent-entry.util";

test("a typed percent becomes basis points", () => {
  for (const text of ["15", "۱۵", "15%", "۱۵٪", " 15 % "]) {
    assert.equal(percentToBasisPoints(text), 1500, text);
  }
  assert.equal(percentToBasisPoints("1.05"), 105);
  assert.equal(percentToBasisPoints("۱٫۰۵"), 105);
  assert.equal(percentToBasisPoints("1.5"), 150);
  assert.equal(percentToBasisPoints("0"), 0);
});

test("a readable percent above 100 stays a number, so that the limit of the field refuses it", () => {
  assert.equal(percentToBasisPoints("101"), 10_100);
});

test("an empty entry is null", () => {
  assert.equal(percentToBasisPoints(""), null);
  assert.equal(percentToBasisPoints("  "), null);
});

test("an entry that cannot be read is the fixed text", () => {
  for (const text of ["abc", "15.", "1.055", "-5", "15 درصد", "%", "15%%", "9".repeat(400)]) {
    assert.equal(percentToBasisPoints(text), UNREADABLE_PERCENT, text);
  }
});

test("the fixed text has no digit that the server could read", () => {
  assert.equal(UNREADABLE_PERCENT, "مقدار نامعتبر");
  assert.ok(Number.isNaN(Number.parseFloat(UNREADABLE_PERCENT)));
});

test("basis points read as a percent with Persian digits", () => {
  assert.equal(basisPointsToPercentText(1500), "۱۵");
  assert.equal(basisPointsToPercentText(105), "۱٫۰۵");
  assert.equal(basisPointsToPercentText(0), "۰");
  assert.equal(basisPointsToPercentText(null), "");
  assert.equal(basisPointsToPercentText(undefined), "");
});

test("the range sentence names the limits as percents", () => {
  assert.equal(percentRangeText(1, 10_000), "عددی بین ۰٫۰۱ تا ۱۰۰ وارد کنید.");
  assert.ok(percentRangeText(0, 10_000).startsWith("عددی بین ۰ تا"));
});
