import assert from "node:assert/strict";
import test from "node:test";

import {
  formatAge,
  formatStaffDate,
  formatStaffDateTime,
  formatStaffMobile,
  formatStaffNumber,
  formatToman,
} from "./staff-format.util";

const now = new Date("2026-12-23T11:00:00.000Z");
const HOUR_MS = 60 * 60_000;
const hoursBefore = (hours: number) => new Date(now.getTime() - hours * HOUR_MS);

test("a date with time is Jalali, in Persian digits and on the Tehran clock", () => {
  assert.equal(formatStaffDateTime(now), "۲ دی ۱۴۰۵، ۱۴:۳۰");
  assert.equal(formatStaffDateTime("2026-12-23T21:00:00.000Z"), "۳ دی ۱۴۰۵، ۰۰:۳۰");
});

test("a date without time is the day in Tehran", () => {
  assert.equal(formatStaffDate(now), "۲ دی ۱۴۰۵");
  assert.equal(formatStaffDate("2026-12-23T21:00:00.000Z"), "۳ دی ۱۴۰۵");
});

test("a mobile is read in three groups, and any other number as it is stored", () => {
  assert.equal(formatStaffMobile("+989121234567"), "0912 123 4567");
  assert.equal(formatStaffMobile("+4915112345678"), "+4915112345678");
});

test("a number has Persian digits and groups", () => {
  assert.equal(formatStaffNumber(1250), "۱٬۲۵۰");
  assert.equal(formatStaffNumber(0), "۰");
});

test("an amount is whole Toman with its unit", () => {
  assert.equal(formatToman(1_250_000), "۱٬۲۵۰٬۰۰۰ تومان");
  assert.equal(formatToman(0), "۰ تومان");
  assert.throws(() => formatToman(1.5), RangeError);
});

test("an amount that is stored in Rial is shown as its Toman, and never as a wrong amount", () => {
  assert.equal(formatToman(12_500_000, "IRR"), "۱٬۲۵۰٬۰۰۰ تومان");
  assert.equal(formatToman(-12_500_000, "IRR"), "\u200E−۱٬۲۵۰٬۰۰۰ تومان");
  assert.equal(formatToman(15, "IRR"), "۱۵ ریال", "it is no whole Toman");
});

test("an age is relative for a week and a date after that", () => {
  assert.equal(formatAge(now, now), "همین حالا");
  assert.equal(formatAge(hoursBefore(3), now), "۳ ساعت پیش");
  assert.equal(formatAge(hoursBefore(25), now), "۱ روز پیش");
  assert.equal(formatAge(hoursBefore(3 * 24).toISOString(), now), "۳ روز پیش");
  assert.equal(formatAge(hoursBefore(8 * 24), now), "۲۴ آذر ۱۴۰۵");
});

test("a value that is no date shows a dash", () => {
  assert.equal(formatStaffDateTime("nonsense"), "—");
  assert.equal(formatStaffDate("nonsense"), "—");
  assert.equal(formatAge("nonsense", now), "—");
});
