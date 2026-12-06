import assert from "node:assert/strict";
import test from "node:test";

import { pageLinkClick, pageWindow } from "./_pagination.util";

const plainClick = {
  altKey: false,
  button: 0,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
};

test("pageWindow keeps the first, last, current and adjacent pages with gaps", () => {
  assert.deepEqual(pageWindow(5, 10), [1, null, 4, 5, 6, null, 10]);
});

test("pageWindow leaves no gap marker between consecutive pages", () => {
  assert.deepEqual(pageWindow(2, 4), [1, 2, 3, 4]);
});

test("pageWindow drops pages outside the range at the first page", () => {
  assert.deepEqual(pageWindow(1, 3), [1, 2, 3]);
});

test("pageWindow drops pages outside the range at the last page", () => {
  assert.deepEqual(pageWindow(9, 9), [1, null, 8, 9]);
});

test("pageLinkClick blocks every click while the pagination is disabled", () => {
  assert.equal(pageLinkClick(plainClick, { hasNavigate: true, isDisabled: true }), "block");
  assert.equal(
    pageLinkClick({ ...plainClick, metaKey: true }, { hasNavigate: false, isDisabled: true }),
    "block",
  );
});

test("pageLinkClick hands a plain primary click to onNavigate", () => {
  assert.equal(pageLinkClick(plainClick, { hasNavigate: true, isDisabled: false }), "navigate");
});

test("pageLinkClick keeps the href for a modified or non-primary click", () => {
  const options = { hasNavigate: true, isDisabled: false };

  assert.equal(pageLinkClick({ ...plainClick, ctrlKey: true }, options), "native");
  assert.equal(pageLinkClick({ ...plainClick, shiftKey: true }, options), "native");
  assert.equal(pageLinkClick({ ...plainClick, altKey: true }, options), "native");
  assert.equal(pageLinkClick({ ...plainClick, metaKey: true }, options), "native");
  assert.equal(pageLinkClick({ ...plainClick, button: 1 }, options), "native");
});

test("pageLinkClick keeps the href when there is no onNavigate", () => {
  assert.equal(pageLinkClick(plainClick, { hasNavigate: false, isDisabled: false }), "native");
});
