import assert from "node:assert/strict";
import test from "node:test";

import {
  draftAfterValueChange,
  draftForTyped,
  readTypedQuantity,
  reconcileDraft,
  visibleDraft,
} from "./typed-quantity.util";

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
  // The server caps the line at 8 after ۹ was typed (the draft expects 9).
  assert.equal(visibleDraft({ text: "۹", typedAt: 9 }, 8), null);
  // The committed answer to the typed text keeps the text.
  assert.equal(visibleDraft({ text: "۱۲", typedAt: 1 }, 12), "۱۲");
});

test("draftForTyped records the value the draft expects, not the value before typing", () => {
  // ۹ typed at 8 commits 9: the draft expects 9.
  assert.deepEqual(draftForTyped(readTypedQuantity("۹", 1, null), 8), {
    text: "۹",
    typedAt: 9,
  });
  // A cleared field commits nothing: the draft expects the current value.
  assert.deepEqual(draftForTyped(readTypedQuantity("", 1, null), 5), {
    text: "",
    typedAt: 5,
  });
  // A clamped value drops the draft.
  assert.equal(draftForTyped(readTypedQuantity("۹", 1, 8), 3), null);
});

test("visibleDraft drops the draft when the value returns to the pre-typing value", () => {
  // Value 8, server cap 8, the person types ۹ (no client max): the commit is 9.
  const draft = draftForTyped(readTypedQuantity("۹", 1, null), 8);
  // The optimistic pending value 9 keeps the typed text.
  assert.equal(visibleDraft(draft, 9), "۹");
  // The server confirms 8 (cap): the stale ۹ is replaced by the line value.
  assert.equal(visibleDraft(draft, 8), null);
});

test("visibleDraft drops the draft when a failed request rolls back to the original value", () => {
  // Value 3, the person types ۷: the pending value is 7.
  const draft = draftForTyped(readTypedQuantity("۷", 1, null), 3);
  assert.equal(visibleDraft(draft, 7), "۷");
  // request-failed clears the pending quantity: the value reverts to 3.
  assert.equal(visibleDraft(draft, 3), null);
});

test("reconcileDraft keeps a cleared field empty only until the value changes (A-B-A)", () => {
  // The person cleared the field at 5.
  let field = {
    draft: draftForTyped(readTypedQuantity("", 1, null), 5),
    value: 5,
  };
  assert.equal(visibleDraft(field.draft, field.value), "");
  // The value moves 5 to 6 from outside: the field shows the line value.
  field = reconcileDraft(field, 6);
  assert.equal(visibleDraft(field.draft, field.value), null);
  // The value moves back to 5: the stale empty draft does not come back.
  field = reconcileDraft(field, 5);
  assert.equal(visibleDraft(field.draft, field.value), null);
});

test("reconcileDraft drops a typed draft after the value leaves and returns (A-B-A)", () => {
  // The person typed ۷ at 3; the optimistic value 7 keeps the text.
  let field = {
    draft: draftForTyped(readTypedQuantity("۷", 1, null), 3),
    value: 3,
  };
  field = reconcileDraft(field, 7);
  assert.equal(visibleDraft(field.draft, field.value), "۷");
  // A button press moves the value to 8, then back to 7.
  field = reconcileDraft(field, 8);
  field = reconcileDraft(field, 7);
  assert.equal(visibleDraft(field.draft, field.value), null);
});

test("reconcileDraft returns the same field while the value is unchanged", () => {
  const field = { draft: { text: "", typedAt: 5 }, value: 5 };
  assert.equal(reconcileDraft(field, 5), field);
});
