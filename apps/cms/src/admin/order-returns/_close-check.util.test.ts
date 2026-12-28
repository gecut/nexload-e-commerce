import assert from "node:assert/strict";
import test from "node:test";

import { checkClose } from "./_close-check.util";

// 4 دی ۱۴۰۵, 09:00 in Tehran. The customer asked on 1 دی.
const facts = {
  earliest: "2026-12-22T20:15:00.000Z",
  now: new Date("2026-12-25T05:30:00.000Z"),
  refundableAmount: 500_000,
};
const typed = { amount: "۲۰۰٬۰۰۰", date: "", outcome: " کالا رسید ", reference: "۸۸۴۲" };

void test("without money only the outcome is sent, whatever stands in the closed boxes", () => {
  assert.deepEqual(checkClose({ ...typed, amount: "x", isMoneyBack: false }, facts), {
    input: { outcome: "کالا رسید" },
    ok: true,
  });
});

void test("with money the amount, the tracking number and the day go along", () => {
  assert.deepEqual(checkClose({ ...typed, isMoneyBack: true }, facts), {
    input: {
      outcome: "کالا رسید",
      refund: { amount: 200_000, reference: "8842", transferredAt: "2026-12-25T05:30:00.000Z" },
    },
    ok: true,
  });
});

void test("every wrong box says its sentence at once", () => {
  assert.deepEqual(checkClose({ amount: "0", date: "دیروز", isMoneyBack: true, outcome: " ", reference: "" }, facts), {
    errors: {
      amount: "مبلغ را به تومان وارد کنید؛ صفر قبول نیست.",
      date: "تاریخ باید از ۱۴۰۵/۱۰/۰۱ تا ۱۴۰۵/۱۰/۰۴ باشد.",
      outcome: "نتیجه را بنویسید.",
      reference: "شماره پیگیری واریز را وارد کنید.",
    },
    ok: false,
  });
});

void test("no more goes back than the order still has, and a minus is no refund", () => {
  const errorOf = (amount: string) => {
    const checked = checkClose({ ...typed, amount, isMoneyBack: true }, facts);

    return checked.ok ? undefined : checked.errors.amount;
  };

  assert.equal(errorOf("500000"), undefined);
  assert.equal(errorOf("500001"), "این مبلغ از پول قابل بازگشت بیشتر است.");
  assert.equal(errorOf("-1000"), "مبلغ را به تومان وارد کنید؛ صفر قبول نیست.");
});
