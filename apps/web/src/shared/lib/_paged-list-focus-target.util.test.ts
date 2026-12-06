import assert from "node:assert/strict";
import test from "node:test";

import { pagedListFocusTarget } from "./_paged-list-focus-target.util";

test("a loaded page with items focuses the list", () => {
  assert.equal(pagedListFocusTarget({ message: null, result: { items: [1] } }), "list");
});

test("a loaded empty page focuses the page heading", () => {
  assert.equal(pagedListFocusTarget({ message: null, result: { items: [] } }), "heading");
});

test("a page that failed to load focuses the async-state message", () => {
  assert.equal(pagedListFocusTarget({ message: "بارگذاری انجام نشد", result: null }), "status");
});

test("a page that is still loading has no focus target yet", () => {
  assert.equal(pagedListFocusTarget({ message: null, result: null }), "none");
});
