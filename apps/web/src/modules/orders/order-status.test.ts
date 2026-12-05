import assert from "node:assert/strict";
import test from "node:test";

import { orderStatusTone } from "./order-status";

test("orderStatusTone gives each order status its tone", () => {
  assert.equal(orderStatusTone("pending-payment"), "warning");
  assert.equal(orderStatusTone("paid"), "success");
  assert.equal(orderStatusTone("processing"), "neutral");
  assert.equal(orderStatusTone("shipped"), "neutral");
  assert.equal(orderStatusTone("delivered"), "success");
  assert.equal(orderStatusTone("cancelled"), "danger");
  assert.equal(orderStatusTone("expired"), "danger");
});
