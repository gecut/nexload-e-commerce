import assert from "node:assert/strict";
import test from "node:test";

import { checkSettlement } from "./settlement-check.util";

// 4 دی ۱۴۰۵, 09:00 in Tehran: before the noon that a typed date is stored with. The order is of 1 دی, late in the evening.
const days = { earliest: "2026-12-22T20:15:00.000Z", now: new Date("2026-12-25T05:30:00.000Z") };
const EMPTY_REFERENCE = "شماره پیگیری واریز را وارد کنید.";
const WRONG_DATE = "تاریخ باید از ۱۴۰۵/۱۰/۰۱ تا ۱۴۰۵/۱۰/۰۴ باشد.";

const checkDate = (date: string) => checkSettlement({ date, reference: "8842" }, days);

test("a reference without a date was transferred now", () => {
  assert.deepEqual(checkDate(" "), {
    ok: true,
    transferredAt: "2026-12-25T05:30:00.000Z",
    transferReference: "8842",
  });
});

test("the days from the order until today are possible, whatever the hour is", () => {
  const possible = { "۱۴۰۵/۱۰/۰۱": "2026-12-22", "1405-10-02": "2026-12-23", "۱۴۰۵/۱۰/۰۴": "2026-12-25" };

  for (const [date, day] of Object.entries(possible)) {
    const checked = checkDate(date);

    assert.equal(checked.ok && checked.transferredAt, `${day}T08:30:00.000Z`, date);
  }
});

test("a day after today, before the order, or of another calendar is a wrong date", () => {
  for (const date of ["۱۴۰۵/۱۰/۰۵", "1505/01/01", "۱۴۰۵/۰۹/۳۰", "1404/10/04", "2026/12/25", "2026-12-25"]) {
    assert.deepEqual(checkDate(date), { dateError: WRONG_DATE, ok: false, referenceError: null }, date);
  }
});

test("every date that the refusal names is accepted", () => {
  for (const earliest of [days.earliest, "2026-12-25T05:00:00.000Z"]) {
    const facts = { earliest, now: days.now };
    const refused = checkSettlement({ date: "دیروز", reference: "8842" }, facts);
    const named = refused.ok ? [] : refused.dateError?.match(/[۰-۹]+\/[۰-۹]+\/[۰-۹]+/gu) ?? [];

    assert.ok(named.length > 0);
    for (const date of named) assert.equal(checkSettlement({ date, reference: "8842" }, facts).ok, true, date);
  }
});

test("an order of today leaves one possible day", () => {
  const checked = checkSettlement(
    { date: "۱۴۰۵/۱۰/۰۳", reference: "8842" },
    { earliest: "2026-12-25T05:00:00.000Z", now: days.now },
  );

  assert.equal(!checked.ok && checked.dateError, "تاریخ فقط می‌تواند ۱۴۰۵/۱۰/۰۴ باشد.");
});

test("a copied reference and a copied date lose their invisible marks and Persian digits", () => {
  assert.deepEqual(checkSettlement({ date: "\u200E۱۴۰۵/۱۰/۰۳\u200F", reference: " ۸۸۴۲\u200E " }, days), {
    ok: true,
    transferredAt: "2026-12-24T08:30:00.000Z",
    transferReference: "8842",
  });
  assert.equal(checkDate("\u200E").ok, true);
});

test("an empty reference and an unreadable date each say their sentence", () => {
  assert.deepEqual(checkSettlement({ date: "", reference: "  " }, days), {
    dateError: null,
    ok: false,
    referenceError: EMPTY_REFERENCE,
  });
  assert.deepEqual(checkDate("۱۴۰۵/۱۳/۰۱"), { dateError: WRONG_DATE, ok: false, referenceError: null });
  assert.deepEqual(checkSettlement({ date: "دیروز", reference: "" }, days), {
    dateError: WRONG_DATE,
    ok: false,
    referenceError: EMPTY_REFERENCE,
  });
});
