import assert from "node:assert/strict";
import test from "node:test";

import { toNotificationProjection } from "./notification.operations";

test("public notification projection redacts ownership and delivery internals", () => {
  const projected = toNotificationProjection({
    actionUrl: null,
    body: "متن اعلان",
    createdAt: "2026-08-23T09:00:00.000Z",
    customer: 42,
    eventKey: "outbox:99",
    id: 5,
    metadata: { recipient: "+989121234567", providerError: "secret", },
    order: 12,
    readAt: null,
    title: "عنوان",
    type: "order-shipped",
    updatedAt: "2026-08-23T09:00:00.000Z",
  });

  assert.deepEqual(projected, {
    actionUrl: null,
    body: "متن اعلان",
    createdAt: "2026-08-23T09:00:00.000Z",
    id: 5,
    orderId: 12,
    readAt: null,
    title: "عنوان",
    type: "order-shipped",
  });
  assert.equal("customer" in projected, false);
  assert.equal("metadata" in projected, false);
  assert.equal("eventKey" in projected, false);
});
