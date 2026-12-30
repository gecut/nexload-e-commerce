import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { OrderRefund } from "./_api.types";

import { useOrderRefundDestination } from "./refund-destination.feature.client";

const refund: OrderRefund = {
  amount: 120_000,
  cause: "order-cancelled",
  hasDestination: false,
  id: 31,
  status: "pending",
  transferReference: null,
  transferredAt: null,
};

function run(answers: Record<string, unknown>, refunds = [refund]) {
  const submitted: string[] = [];
  const page = runFeature(
    () => useOrderRefundDestination({ onSubmitted: async () => void submitted.push("submitted"), orderId: 7, refunds }),
    { answers },
  );

  return page.then((opened) => ({ page: opened, submitted }));
}

test("the account goes to the first refund that waits for one, in the form the shop stores", async () => {
  const { page, submitted } = await run(
    { "POST /orders/7/refunds/32/destination": {} },
    [{ ...refund, hasDestination: true }, { ...refund, id: 32 }, { ...refund, id: 33 }],
  );

  await page.act(({ setHolderName, setValue }) => {
    setValue("IR۵۸ ۰۵۴۰ ۱۰۵۱ ۸۰۰۲ ۱۲۷۳ ۱۱۳۰ ۰۷");
    setHolderName("  مریم رضایی ");
  });
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.calls, [{
    body: { holderName: "مریم رضایی", sheba: "IR580540105180021273113007" },
    method: "POST",
    path: "/orders/7/refunds/32/destination",
  }]);
  assert.deepEqual(submitted, ["submitted"]);
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("nothing is asked when no refund waits for an account", async () => {
  const { page } = await run({}, [{ ...refund, hasDestination: true }, { ...refund, status: "paid" }]);

  assert.equal(page.now.isNeeded, false);
  await page.act(({ submit }) => submit());
  assert.equal(page.calls.length, 0);
  await page.close();
});

test("wrong fields are named and nothing is sent; another kind of account starts without errors", async () => {
  const { page } = await run({});

  assert.equal(page.now.values.kind, "sheba");
  await page.act(({ setValue }) => setValue("12"));
  await page.act(({ submit }) => submit());
  assert.ok(page.now.errors.value);
  assert.equal(page.now.errors.holderName, "نام صاحب حساب را وارد کنید (حداقل ۲ نویسه).");
  assert.equal(page.calls.length, 0);

  await page.act(({ setKind }) => setKind("something-else"));
  assert.ok(page.now.errors.value);
  await page.act(({ setKind }) => setKind("cardNumber"));
  assert.deepEqual(page.now.errors, {});
  assert.deepEqual(page.now.values, { holderName: "", kind: "cardNumber", value: "12" });
  await page.close();
});

test("a refused account says why and keeps what was written", async () => {
  const { page, submitted } = await run({ "POST /orders/7/refunds/31/destination": refusal(409, "CONFLICT", "این بازگشت وجه انجام شده است.") });

  await page.act(({ setHolderName, setKind, setValue }) => {
    setKind("cardNumber");
    setValue("6037997500000006");
    setHolderName("مریم رضایی");
  });
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.calls[0]?.body, { cardNumber: "6037997500000006", holderName: "مریم رضایی" });
  assert.deepEqual(page.now.notice, { text: "این بازگشت وجه انجام شده است.", tone: "danger" });
  assert.equal(page.now.values.value, "6037997500000006");
  assert.deepEqual(submitted, []);
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("the customer can read how the refund is paid", async () => {
  const { page } = await run({});

  assert.equal(
    page.now.explanation,
    "برای بازگشت وجه، شماره شبا یا شماره کارت حساب خود را وارد کنید. بازگشت وجه به‌صورت دستی و توسط واحد مالی انجام می‌شود. شماره شبا ترجیح داده می‌شود.",
  );
  await page.close();
});

test("a second press while the account is on its way sends nothing", async () => {
  const { page } = await run({ "POST /orders/7/refunds/31/destination": () => new Promise(() => {}) });

  await page.act(({ setHolderName, setKind, setValue }) => {
    setKind("cardNumber");
    setValue("6037997500000006");
    setHolderName("مریم رضایی");
  });
  await page.act(({ submit }) => submit());
  await page.act(({ submit }) => submit());

  assert.equal(page.calls.length, 1);
  await page.close();
});
