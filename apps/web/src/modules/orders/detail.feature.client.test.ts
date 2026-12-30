import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { OrderDetail } from "./_api.types";

import { useOrderDetail } from "./detail.feature.client";

const order = {
  address: { city: "تهران", fullAddress: "خیابان نمونه", phone: "+989120000000", postalCode: "1234567890", province: "تهران", receiverName: "مریم" },
  availableActions: ["pay", "cancel"],
  createdAt: "2026-12-01T08:00:00.000Z",
  discount: 0,
  id: 7,
  items: [],
  number: "S-7",
  paidAt: null,
  refunds: [],
  returns: [],
  shipment: null,
  status: "pending-payment",
} as unknown as OrderDetail;

const run = (answers: Record<string, unknown>) => runFeature(() => useOrderDetail(order), { answers });

test("paying opens the gateway, and a second try after a failure asks for the same payment", async () => {
  let isDown = true;
  const page = await run({
    "POST /payments/attempts": () => (isDown ? refusal(503, "SERVICE_UNAVAILABLE", "درگاه پاسخ نمی‌دهد.") : { attemptId: 1, redirectUrl: "https://gateway.test/1" }),
  });

  await page.act(({ pay }) => pay.run());
  assert.ok(page.now.pay.error);
  assert.equal(page.now.isPending, false);
  isDown = false;
  await page.act(({ pay }) => pay.run());

  assert.deepEqual(page.left, ["https://gateway.test/1"]);
  // The page is on its way to the gateway, so nothing may be pressed again.
  assert.equal(page.now.isPending, true);
  const keys = page.calls.map(({ body }) => (body as { idempotencyKey: string }).idempotencyKey);

  assert.equal(keys[0], keys[1]);
  await page.close();
});

test("a cancelled order closes the question at once and is read again", async () => {
  const cancelled = { ...order, availableActions: [], status: "cancelled" };
  const page = await run({ "GET /orders/7": cancelled, "POST /orders/7/cancel": cancelled });
  let isDone: boolean | undefined;

  await page.act(({ cancel }) => cancel.setReason(" چ "));
  assert.equal(page.now.cancel.canRun, false);
  await page.act(({ cancel }) => cancel.setReason("پشیمان شدم"));
  assert.equal(page.now.cancel.canRun, true);
  await page.act(async ({ cancel }) => {
    isDone = await cancel.run();
  });

  assert.equal(isDone, true);
  assert.deepEqual(page.calls.map(({ body, method, path }) => [method, path, body]), [
    ["POST", "/orders/7/cancel", { reason: "پشیمان شدم" }],
    ["GET", "/orders/7", ""],
  ]);
  assert.deepEqual(page.now.can, { cancel: false, pay: false, submitRefundDestination: false });
  assert.equal(page.now.notice?.tone, "success");
  assert.equal(page.now.cancel.reason, "");
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("a refused cancellation keeps the reason and the order", async () => {
  const page = await run({ "POST /orders/7/cancel": refusal(409, "CONFLICT", "سفارش ارسال شده است.") });
  let isDone: boolean | undefined;

  await page.act(({ cancel }) => cancel.setReason("پشیمان شدم"));
  await page.act(async ({ cancel }) => {
    isDone = await cancel.run();
  });

  assert.equal(isDone, false);
  assert.deepEqual(page.now.notice, { text: "سفارش ارسال شده است.", tone: "danger" });
  assert.equal(page.now.cancel.reason, "پشیمان شدم");
  assert.equal(page.now.order, order);
  await page.close();
});
