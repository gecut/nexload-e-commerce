import assert from "node:assert/strict";
import test from "node:test";

import { cartHandlers } from "./cart.operations";

test("cart operations expose the authoritative discount quote handler", () => {
  assert.equal(typeof cartHandlers.quote, "function");
});
