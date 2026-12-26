import assert from "node:assert/strict";
import test from "node:test";

import { formatToman } from "@/shared/lib/staff-format.util";

import { adjustmentReading, checkAdjustment, parseAdjustmentAmount } from "./_adjustment-check.util";

void test("the typed amount of a change is read as people write it", () => {
  const cases: [string, number | null][] = [
    ["125000", 125_000],
    [" ۱۲۵۰۰۰ ", 125_000],
    ["۱۲۵٬۰۰۰", 125_000],
    ["125,000", 125_000],
    ["۱۲۵،۰۰۰", 125_000],
    ["125 000", 125_000],
    ["-۱۲۵۰۰۰", -125_000],
    ["۱۲۵٬۰۰۰-", -125_000],
    ["- 125000", -125_000],
    ["\u2212125000", -125_000],
    ["\u200E-125000", -125_000],
    ["", null],
    ["  ", null],
    ["-", null],
    ["0", null],
    ["۰", null],
    ["-0", null],
    ["125هزار", null],
    ["-125000-", null],
    ["125.5", null],
    ["1,250٬000", 1_250_000],
    ["12 500", 12_500],
    ["125,5", null],
    ["۱۲۵،۵", null],
    ["1,25", null],
    ["12,5000", null],
    ["1250,000", null],
    ["125,,000", null],
    [",125", null],
    ["۱۲۵/۰۰۰", null],
    ["99999999999999999999", null],
  ];

  for (const [typed, amount] of cases) assert.equal(parseAdjustmentAmount(typed), amount, JSON.stringify(typed));
});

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
