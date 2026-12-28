import assert from "node:assert/strict";
import test from "node:test";

import { moveMessage } from "./_section-move.util";

test("after a move the screen reader hears the new place, counted with the fixed first section", () => {
  assert.equal(moveMessage({ label: "برندها", rowCount: 9, to: 0 }), "«برندها» حالا بخش ۲ از ۱۰ است.");
  assert.equal(moveMessage({ label: "بنر", rowCount: 9, to: 8 }), "«بنر» حالا بخش ۱۰ از ۱۰ است.");
});
