import assert from "node:assert/strict";
import test from "node:test";

import { shouldCountAgain } from "./_menu-refresh.util";

const saved = { countedStatus: "new", isInDrawer: false, isUnsaved: false, savedStatus: "resolved" };

test("the menu counts again after a save that changed the status", () => {
  assert.equal(shouldCountAgain(saved), true);
});

test("a save that leaves the status as it was changes no number", () => {
  assert.equal(shouldCountAgain({ ...saved, savedStatus: "new" }), false);
});

test("the menu waits as long as the form holds text that is not saved", () => {
  assert.equal(shouldCountAgain({ ...saved, isUnsaved: true }), false);
});

test("a message in a drawer refreshes nothing, because that would drop the text of the page behind", () => {
  assert.equal(shouldCountAgain({ ...saved, isInDrawer: true }), false);
});
