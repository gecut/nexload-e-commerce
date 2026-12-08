import assert from "node:assert/strict";
import test from "node:test";

import { isVisible } from "./_visibility.util";

const rects = (length: number) => () => ({ length }) as DOMRectList;

test("uses checkVisibility where the browser has it", () => {
  assert.equal(isVisible({ checkVisibility: () => true, getClientRects: rects(0) }), true);
  assert.equal(isVisible({ checkVisibility: () => false, getClientRects: rects(1) }), false);
});

test("falls back to the layout boxes where checkVisibility is missing (Safari before 17.4, Chrome before 105)", () => {
  assert.equal(isVisible({ getClientRects: rects(1) }), true);
  // `display: none` (the field below `lg`) leaves no box.
  assert.equal(isVisible({ getClientRects: rects(0) }), false);
});
