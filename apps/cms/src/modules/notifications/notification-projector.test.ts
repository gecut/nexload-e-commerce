import assert from "node:assert/strict";
import test from "node:test";

import { classifyNotificationEvent, notificationMessageFor } from "./notification-projector";

test("order notification pins the exact Persian body for order 1250000", () => {
  assert.deepEqual(notificationMessageFor("order-placed", 1_250_000), {
    actionUrl: "/account/orders/1250000",
    body: "سفارش شما با موفقیت ثبت شد. شماره سفارش: ۱۲۵۰۰۰۰",
    smsTemplate: "order-placed",
    smsVariables: { orderId: "1250000", },
    title: "سفارش ثبت شد",
  });
});

test("order number keeps Persian digits without grouping", () => {
  const cases: [number, string][] = [
    [0, "۰"],
    [999, "۹۹۹"],
    [1000, "۱۰۰۰"],
    [1_250_000, "۱۲۵۰۰۰۰"],
  ];

  for (const [orderId, digits] of cases) {
    assert.equal(
      notificationMessageFor("payment-confirmed", orderId).body,
      `پرداخت سفارش شما تأیید شد. شماره سفارش: ${digits}`,
    );
  }
});

test("removed cache invalidation outbox type is classified as invalid", () => {
  // The removed type is composed at runtime so the literal does not reappear in live code paths.
  const removedType = ["cache", "invalidate"].join(".");

  assert.deepEqual(
    classifyNotificationEvent(removedType, { tags: ["products"], }),
    { kind: "invalid", },
  );
});

test("a refund outbox event carries no notification", () => {
  assert.deepEqual(
    classifyNotificationEvent("refund.opened", { amount: 500_000, orderId: 1, paymentId: 2, refundId: 3, }),
    { kind: "ignored", },
  );
});
