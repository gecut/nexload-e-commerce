import assert from "node:assert/strict";
import test from "node:test";

import { keptPage, refusal, runFeature } from "@test/run-feature";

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
  assert.deepEqual(page.now.can, { cancel: false, openReceipt: false, pay: false, submitRefundDestination: false });
  assert.deepEqual(page.now.pay.note, { paid: false, text: "این سفارش لغو شده است." });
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
  // For the open question: a message on the page would stand behind it.
  assert.equal(page.now.cancel.refusal, "سفارش ارسال شده است.");
  assert.equal(page.now.notice, null);
  assert.equal(page.now.cancel.reason, "پشیمان شدم");
  assert.equal(page.now.order, order);
  await page.act(({ cancel }) => cancel.start());
  assert.equal(page.now.cancel.refusal, null);
  await page.close();
});

test("a reason that is too short or too long is named and nothing is sent, until the customer writes another one", async () => {
  const page = await run({});
  let isDone: boolean | undefined;

  await page.act(async ({ cancel }) => {
    isDone = await cancel.run();
  });
  assert.equal(isDone, false);
  assert.equal(page.now.cancel.error, "دلیل لغو را بنویسید (حداقل ۳ نویسه).");
  await page.act(({ cancel }) => cancel.setReason("a".repeat(501)));
  assert.equal(page.now.cancel.error, null);
  assert.equal(page.now.cancel.canRun, false);
  await page.act(({ cancel }) => cancel.run());

  assert.equal(page.now.cancel.error, "دلیل لغو حداکثر ۵۰۰ نویسه است.");
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a second press while a cancellation or a payment is on its way sends nothing", async () => {
  const page = await run({ "POST /orders/7/cancel": () => new Promise(() => {}) });

  await page.act(({ cancel }) => cancel.setReason("پشیمان شدم"));
  await page.act(({ cancel }) => cancel.run());
  await page.act(({ cancel }) => cancel.run());
  await page.act(({ pay }) => pay.run());

  assert.deepEqual(page.calls.map(({ path }) => path), ["/orders/7/cancel"]);
  await page.close();
});

test("the customer can read what a cancellation does; an order that waits for its payment has no receipt and no note", async () => {
  const page = await run({});

  assert.equal(page.now.cancel.explanation, "با تأیید شما، سفارش لغو و موجودی اقلام بازگردانده می‌شود.");
  assert.equal(page.now.can.openReceipt, false);
  assert.equal(page.now.pay.note, null);
  await page.close();
});

test("a paid order has a receipt and says that nothing is left to pay", async () => {
  const paid = { ...order, availableActions: [], paidAt: "2026-12-02T08:00:00.000Z", status: "paid" } as unknown as OrderDetail;
  const page = await runFeature(() => useOrderDetail(paid));

  assert.equal(page.now.can.openReceipt, true);
  assert.deepEqual(page.now.pay.note, { paid: true, text: "این سفارش نیاز به پرداخت ندارد." });
  await page.close();
});

test("a sent account for a refund is confirmed, and the order is read again", async () => {
  const page = await run({ "GET /orders/7": { ...order, availableActions: [] } });

  assert.equal(page.now.refundDestination.confirmation, null);
  await page.act(({ refundDestination }) => refundDestination.saved());

  assert.deepEqual(page.now.refundDestination.confirmation, {
    text: "بازگشت وجه پس از بررسی واحد مالی به همین حساب واریز می‌شود.",
    title: "اطلاعات حساب ثبت شد",
  });
  assert.deepEqual(page.calls.map(({ method, path }) => [method, path]), [["GET", "/orders/7"]]);
  await page.close();
});

test("a payment that ended at the gateway is started anew for the same order", async () => {
  const ended = new Set<string>();
  const page = await run({
    "POST /payments/attempts": ({ body }: { body: unknown }) => {
      const { idempotencyKey } = body as { idempotencyKey: string };

      if (ended.has(idempotencyKey)) return refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست.");
      ended.add(idempotencyKey);

      return ended.size === 1
        ? refusal(503, "SERVICE_UNAVAILABLE", "درگاه پاسخ نمی‌دهد.")
        : { redirectUrl: "https://gateway.test/2" };
    },
  });

  await page.act(({ pay }) => pay.run());
  await page.act(({ pay }) => pay.run());

  assert.deepEqual(page.left, ["https://gateway.test/2"]);
  await page.close();
});

test("an order that cannot be paid any more is read again, and its note says why", async () => {
  const page = await run({
    "GET /orders/7": { ...order, availableActions: [], paidAt: "2026-12-02T08:00:00.000Z", status: "paid" },
    "POST /payments/attempts": refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست."),
  });

  await page.act(({ pay }) => pay.run());

  assert.equal(page.now.can.pay, false);
  assert.deepEqual(page.now.pay.note, { paid: true, text: "این سفارش نیاز به پرداخت ندارد." });
  assert.equal(page.now.pay.error, null);
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("an order that is still open but refuses a payment says so", async () => {
  const page = await run({
    "GET /orders/7": order,
    "POST /payments/attempts": refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست."),
  });

  await page.act(({ pay }) => pay.run());

  assert.equal(page.now.pay.error, "اکنون نمی‌توان این سفارش را پرداخت کرد. چند دقیقه بعد دوباره تلاش کنید.");
  await page.close();
});

test("two presses in the same moment ask for one payment", async () => {
  const page = await run({ "POST /payments/attempts": { redirectUrl: "https://gateway.test/1" } });

  await page.act(({ pay }) => {
    void pay.run();

    return pay.run();
  });

  assert.equal(page.calls.length, 1);
  await page.close();
});

for (const way of ["the same page", "another page of the shop"]) {
  test(`a customer who comes back from the gateway to ${way} can pay again and sees what became of the order`, async () => {
    const { hide, Kept, show } = keptPage();
    const page = await runFeature(() => useOrderDetail(order), {
      answers: { "GET /orders/7": order, "POST /payments/attempts": { redirectUrl: "https://gateway.test/1" } },
      within: Kept,
    });

    await page.act(({ pay }) => pay.run());
    assert.equal(page.now.isPending, true);
    await page.act(() => {
      if (way === "the same page") window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
      else hide();
    });
    await page.act(() => show());

    assert.equal(page.now.isPending, false);
    assert.deepEqual(page.calls.map(({ method, path }) => `${method} ${path}`), ["POST /payments/attempts", "GET /orders/7"]);
    await page.close();
  });
}
