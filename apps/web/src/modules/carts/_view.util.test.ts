import assert from "node:assert/strict";
import test from "node:test";

import { cartView } from "./_view.util";

test("an unloaded cart is loading, never empty", () => {
  assert.equal(cartView("idle", 0), "loading");
});

test("a cart that failed to load is an error, never empty", () => {
  assert.equal(cartView("error", 0), "error");
});

test("a loaded cart without lines is empty", () => {
  assert.equal(cartView("ready", 0), "empty");
});

test("a loaded cart with lines shows the lines", () => {
  assert.equal(cartView("ready", 3), "items");
});
