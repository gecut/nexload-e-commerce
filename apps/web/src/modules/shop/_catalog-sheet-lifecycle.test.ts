import assert from "node:assert/strict";
import test from "node:test";

import { sheetLostToOtherOverlay } from "./_catalog-sheet-lifecycle";

test("a sheet that closed stays mounted, so its exit completion can apply the choice", () => {
  assert.equal(sheetLostToOtherOverlay(null), false);
});

test("a sheet still owns the screen while a catalog sheet overlay is active", () => {
  assert.equal(sheetLostToOtherOverlay("sort-sheet"), false);
  assert.equal(sheetLostToOtherOverlay("filter-sheet"), false);
});

test("another overlay taking the screen drops the sheet at once", () => {
  assert.equal(sheetLostToOtherOverlay("cart-drawer"), true);
  assert.equal(sheetLostToOtherOverlay("mobile-menu"), true);
});
