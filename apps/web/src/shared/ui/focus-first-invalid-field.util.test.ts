import assert from "node:assert/strict";
import test from "node:test";

import { focusFirstInvalidField, invalidFieldSelector } from "./focus-first-invalid-field.util";

test("focuses the first invalid field the root returns", () => {
  let focused = 0;
  let asked = "";
  const root = {
    querySelector(selector: string) {
      asked = selector;

      return { focus: () => { focused += 1; } };
    },
  };

  assert.equal(focusFirstInvalidField(root), true);
  assert.equal(asked, invalidFieldSelector);
  assert.equal(focused, 1);
});

test("does nothing when no field is invalid or the root is gone", () => {
  assert.equal(focusFirstInvalidField({ querySelector: () => null }), false);
  assert.equal(focusFirstInvalidField(null), false);
});

test("the selector covers text fields and the trigger of an invalid select", () => {
  assert.match(invalidFieldSelector, /input\[aria-invalid="true"\]/);
  assert.match(invalidFieldSelector, /textarea\[aria-invalid="true"\]/);
  assert.match(invalidFieldSelector, /\[data-invalid="true"\] > \[data-slot="select-trigger"\]/);
});
