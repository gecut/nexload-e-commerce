import assert from "node:assert/strict";
import test from "node:test";

import {
  draftAfterValueChange,
  readTypedQuantity,
  visibleDraft,
} from "./_quantity";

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

test("visibleDraft keeps a draft typed against the current value, even unreadable text", () => {
  // The person cleared the field; nothing committed, the value is still 5.
  assert.equal(visibleDraft({ text: "", typedAt: 5 }, 5), "");
  assert.equal(visibleDraft(null, 5), null);
});

test("visibleDraft drops the draft when the value changes from outside", () => {
  // The field was cleared at 5, then the server or another control moved the value to 6.
  assert.equal(visibleDraft({ text: "", typedAt: 5 }, 6), null);
  // The server caps the line at 8 after ۹ was typed.
  assert.equal(visibleDraft({ text: "۹", typedAt: 3 }, 8), null);
  // The committed answer to the typed text keeps the text.
  assert.equal(visibleDraft({ text: "۱۲", typedAt: 1 }, 12), "۱۲");
});
