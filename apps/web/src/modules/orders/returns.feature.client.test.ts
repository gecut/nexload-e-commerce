import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { ReturnOptions } from "./_api.types";

import { type OrderReturnsOptions, useOrderReturns } from "./returns.feature.client";

const open: ReturnOptions = {
  acceptedReasons: ["defect"],
  conditionText: "",
  deadline: "2027-01-02T20:29:59.999Z",
  items: [{ id: 4, refusal: null, returnableQuantity: 2, title: "کلاه", variantTitle: "آبی" }],
  refusal: null,
};
const ended: ReturnOptions = { ...open, refusal: "window-ended" };
const endedText = "مهلت بازگرداندن کالاهای این سفارش ۱۲ دی ۱۴۰۵ تمام شد.";
const order: OrderReturnsOptions["order"] = { availableActions: ["request-return"], id: 7, returns: [] };

async function run(initialOptions: null | ReturnOptions, answers: Record<string, unknown> = {}, shownOrder = order) {
  const refreshed: string[] = [];
  const page = await runFeature(
    () => useOrderReturns({ initialOptions, order: shownOrder, refreshOrder: async () => void refreshed.push("refreshed") }),
    { answers },
  );
  const press = async () => {
    let result: string | undefined;

    await page.act(async ({ open: openForm }) => {
      result = await openForm();
    });

    return result;
  };

  return { page, press, refreshed };
}

test("the form opens at once when the page knows what can be asked for", async () => {
  const { page, press } = await run(open);

  assert.equal(page.now.can.request, true);
  assert.equal(page.now.explanation, "تا پایان ۱۲ دی ۱۴۰۵ می‌توانید درخواست بدهید.");
  assert.equal(await press(), "form");
  assert.equal(page.calls.length, 0);
  assert.equal(page.now.isOpening, false);
  await page.close();
});

test("what can be asked for is read with the press when the page does not know it", async () => {
  const { page, press } = await run(null, { "GET /orders/7/returns/options": open });

  assert.equal(await press(), "form");
  assert.deepEqual(page.calls.map(({ method, path }) => [method, path]), [["GET", "/orders/7/returns/options"]]);
  assert.deepEqual(page.now.options, open);
  await page.close();
});

test("a time limit that ended while the page was open is told, and the order is read again", async () => {
  const { page, press, refreshed } = await run(null, { "GET /orders/7/returns/options": ended });

  assert.equal(await press(), "refused");
  assert.deepEqual(page.now.notice, { text: endedText, tone: "danger" });
  assert.deepEqual(refreshed, ["refreshed"]);
  // Nobody promises a time any more.
  assert.equal(page.now.explanation, "برای هر کالا یک درخواست جدا بفرستید.");
  assert.equal(page.now.isOpening, false);
  await page.close();
});

test("a failed reading says why, and the next press tries again", async () => {
  let isDown = true;
  const { page, press, refreshed } = await run(null, {
    "GET /orders/7/returns/options": () => (isDown ? refusal(400, "BAD_REQUEST", "بعداً تلاش کنید.") : open),
  });

  assert.equal(await press(), "unread");
  assert.deepEqual(page.now.notice, { text: "بعداً تلاش کنید.", tone: "danger" });
  assert.deepEqual(refreshed, []);
  isDown = false;
  assert.equal(await press(), "form");
  assert.equal(page.now.notice, null);
  await page.close();
});

test("an order that cannot go back says why without a press", async () => {
  const { page } = await run(ended, {}, { ...order, availableActions: [] });

  assert.equal(page.now.can.request, false);
  assert.equal(page.now.refusal, endedText);
  assert.equal(page.now.notice, null);
  await page.close();
});

test("a photo of a request is read from the shop", async () => {
  const { page } = await run(open);

  assert.match(page.now.photoUrl(31), /^https?:\/\/.+\/returns\/photos\/31$/);
  await page.close();
});

test("the customer can read where the answer to a sent request comes", async () => {
  const { page } = await run(open);

  assert.deepEqual(page.now.confirmation, { text: "پاسخ فروشگاه را همین‌جا و در اعلان‌ها می‌بینید.", title: "درخواست شما ثبت شد" });
  await page.close();
});
