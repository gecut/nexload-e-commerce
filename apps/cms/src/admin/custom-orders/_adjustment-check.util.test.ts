import assert from "node:assert/strict";
import test from "node:test";

import { formatToman } from "@/shared/lib/staff-format.util";

import { adjustmentReading, checkAdjustment } from "./_adjustment-check.util";

void test("a change takes away no more than the whole amount of the order", () => {
  const tooMuch = { message: "این مبلغ از کل مبلغ سفارش بیشتر است.", ok: false };

  assert.deepEqual(checkAdjustment("-500,001", 500_000), tooMuch);
  assert.deepEqual(checkAdjustment("500,000-", 500_000), { amount: -500_000, ok: true });
  assert.deepEqual(checkAdjustment("900,000", 500_000), { amount: 900_000, ok: true });
  assert.deepEqual(checkAdjustment("1,000", -5_000), { amount: 1_000, ok: true }, "a way back from an old mistake");
  assert.deepEqual(checkAdjustment("", 500_000), { message: "مبلغ را به تومان وارد کنید؛ صفر قبول نیست.", ok: false });
});

void test("the form promises only an amount that it would send", () => {
  assert.equal(adjustmentReading("50,000-", 500_000), `مبلغی که ثبت می‌شود: -${formatToman(50_000)}`);
  assert.equal(adjustmentReading("۹۰۰٬۰۰۰", 500_000), `مبلغی که ثبت می‌شود: ${formatToman(900_000)}`);
  for (const typed of ["", "125,5", "0", "-500,001"]) assert.equal(adjustmentReading(typed, 500_000), "", typed);
});
