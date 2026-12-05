import assert from "node:assert/strict";
import test from "node:test";

import {
  clampQuantity,
  draftAfterValueChange,
  parseQuantityInput,
  readTypedQuantity,
} from "./_quantity";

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

test("readTypedQuantity keeps typed text and commits each whole number", () => {
  assert.deepEqual(readTypedQuantity("۱", 1, 20), { commit: 1, draft: "۱" });
  assert.deepEqual(readTypedQuantity("۱۲", 1, 20), { commit: 12, draft: "۱۲" });
});

test("readTypedQuantity keeps unreadable text without committing", () => {
  assert.deepEqual(readTypedQuantity("", 1, 20), { commit: null, draft: "" });
});

test("readTypedQuantity drops the draft when the value is clamped", () => {
  assert.deepEqual(readTypedQuantity("۹", 1, 8), { commit: 8, draft: null });
});

test("typing two digits survives the line going pending between them", () => {
  // First digit commits 1 and the line goes pending; its answer moves the value to 1.
  let draft = readTypedQuantity("۱", 1, null).draft;
  draft = draftAfterValueChange(draft, 1);
  assert.equal(draft, "۱");
  // Second digit lands while the line is pending; the field stays editable.
  const second = readTypedQuantity("۱۲", 1, null);
  assert.equal(second.commit, 12);
  draft = draftAfterValueChange(second.draft, 12);
  assert.equal(draft, "۱۲");
});

test("draftAfterValueChange drops a draft the committed value no longer matches", () => {
  // The server caps the line at 8 after ۹ was typed.
  assert.equal(draftAfterValueChange("۹", 8), null);
  // A button press moves the value away from the typed text.
  assert.equal(draftAfterValueChange("۱۲", 13), null);
  assert.equal(draftAfterValueChange(null, 4), null);
});
