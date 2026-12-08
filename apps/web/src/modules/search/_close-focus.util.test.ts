import assert from "node:assert/strict";
import test from "node:test";

import { restoresFocusOnClose } from "./_close-focus.util";

test("a tap on the back arrow does not send focus back: on a phone it would reopen the keyboard", () => {
  assert.equal(restoresFocusOnClose("pointer", "pointer"), false);
  assert.equal(restoresFocusOnClose("keyboard", "pointer"), false);
});

test("Esc, or the back arrow pressed from a keyboard or a screen reader, sends focus back", () => {
  assert.equal(restoresFocusOnClose("pointer", "keyboard"), true);
  assert.equal(restoresFocusOnClose("keyboard", "keyboard"), true);
});

test("the Back button follows how the sheet was opened", () => {
  assert.equal(restoresFocusOnClose("pointer", "history"), false);
  assert.equal(restoresFocusOnClose("keyboard", "history"), true);
});
