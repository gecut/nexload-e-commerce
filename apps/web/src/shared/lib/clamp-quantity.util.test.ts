import assert from "node:assert/strict";
import test from "node:test";

import { clampQuantity } from "./clamp-quantity.util";

test("clampQuantity raises a value below the minimum to the minimum", () => {
  assert.equal(clampQuantity(0, 1, 10), 1);
});

test("clampQuantity lowers a value above the maximum to the maximum", () => {
  assert.equal(clampQuantity(11, 1, 10), 10);
});

test("clampQuantity keeps any value above the minimum when there is no maximum", () => {
  assert.equal(clampQuantity(5, 1, null), 5);
});
