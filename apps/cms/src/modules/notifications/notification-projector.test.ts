import assert from "node:assert/strict";
import test from "node:test";

import {
  classifyNotificationEvent,
  notificationMessageFor,
} from "./notification-projector";

test("notification projector owns only supported commerce events", () => {
  assert.deepEqual(classifyNotificationEvent("order.shipped", { orderId: 12, }), {
    kind: "notification",
    orderId: 12,
    type: "order-shipped",
  });
  assert.deepEqual(classifyNotificationEvent("payment.verified", {
    orderId: 12,
    paymentId: 9,
    succeeded: true,
  }), {
    kind: "notification",
    orderId: 12,
    type: "payment-confirmed",
  });
  assert.deepEqual(classifyNotificationEvent("payment.verified", {
    orderId: 12,
    paymentId: 9,
    succeeded: false,
  }), { kind: "ignored", });
  assert.deepEqual(classifyNotificationEvent("cache.invalidate", {
    action: "updated",
    affectedParents: [],
    entity: "product",
  }), { kind: "ignored", });
  assert.deepEqual(classifyNotificationEvent("not-a-contract-event", {}), {
    kind: "invalid",
  });
});

test("notification content is Persian and contains no delivery-private data", () => {
  const message = notificationMessageFor("order-shipped", 12);

  assert.equal(message.title, "سفارش شما ارسال شد");
  assert.match(message.body, /۱۲/);
  assert.equal(message.actionUrl, "/account/orders/12");
  assert.equal(message.smsTemplate, "order-shipped");
  assert.deepEqual(message.smsVariables, { orderId: "12", });
  assert.equal("recipient" in message, false);
  assert.equal("provider" in message, false);
  assert.equal("lastError" in message, false);
});
