import assert from "node:assert/strict";
import test from "node:test";

import { isFormUnsaved } from "./_unsaved-form.util";

test("typed text is not stored before the save", () => {
  assert.equal(isFormUnsaved({ isModified: true, isSubmitted: false }), true);
});

test("a refused save stored nothing, although Payload calls the form unmodified then", () => {
  assert.equal(isFormUnsaved({ isModified: false, isSubmitted: true }), true);
  assert.equal(isFormUnsaved({ isModified: true, isSubmitted: true }), true, "the person corrects it");
});

test("after a save that worked nothing waits", () => {
  assert.equal(isFormUnsaved({ isModified: false, isSubmitted: false }), false);
});
