import assert from "node:assert/strict";
import test from "node:test";

import { notificationOutboxEventSchema, outboxEventSchema, searchOutboxEventSchema } from "./outbox-event.schema";

const productSync = { payload: { productId: 5 }, type: "search.product.sync" };
const rebuild = { payload: {}, type: "search.catalog.rebuild" };
const orderPlaced = { payload: { orderId: 7 }, type: "order.placed" };

test("search events accept a product sync and a catalog rebuild", () => {
  assert.equal(searchOutboxEventSchema.safeParse(productSync).success, true);
  assert.equal(searchOutboxEventSchema.safeParse(rebuild).success, true);
});

test("a catalog rebuild event rejects extra payload keys", () => {
  const result = searchOutboxEventSchema.safeParse({ payload: { x: 1 }, type: "search.catalog.rebuild" });
  assert.equal(result.success, false);
  assert.equal(result.success ? undefined : result.error.issues[0]?.code, "unrecognized_keys");
});

test("the outbox event union accepts notification and search events", () => {
  assert.equal(outboxEventSchema.safeParse(orderPlaced).success, true);
  assert.equal(outboxEventSchema.safeParse(productSync).success, true);
});

test("the notification schema rejects a search event", () => {
  assert.equal(notificationOutboxEventSchema.safeParse(productSync).success, false);
});
