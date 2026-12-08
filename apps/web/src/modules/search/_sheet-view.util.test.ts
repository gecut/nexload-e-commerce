import assert from "node:assert/strict";
import test from "node:test";

import type { SuggestionState } from "./_suggestions.util";

import { sheetViewOf } from "./_sheet-view.util";

const loading = (previousQuery: null | string): SuggestionState => ({
  previous: [],
  previousQuery,
  previousTotal: 0,
  status: "loading",
});

test("the sheet is idle before typing and during a load from an empty field", () => {
  assert.equal(sheetViewOf({ status: "idle" }), "idle");
  assert.equal(sheetViewOf(loading(null)), "idle");
});

test("a slow load after a not-found or an error stays in the results view", () => {
  assert.equal(sheetViewOf({ query: "کلاه", status: "empty" }), "results");
  assert.equal(sheetViewOf({ query: "کلاه", status: "error" }), "results");
  assert.equal(sheetViewOf(loading("کلاه")), "results");
});
