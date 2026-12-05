import assert from "node:assert/strict";
import test from "node:test";

import {
  formatDate,
  formatDecimal,
  formatMoney,
  formatNumber,
  formatPaddedNumber,
  formatRelative,
} from "./format";

// Expected strings pinned from the output of the earlier Intl("fa-IR") implementation.
// Any string with U+066C (٬), U+200C, U+200F, or U+00A0 is annotated with explicit escapes.
const EXPECTED = {
  money: {
    oneMillionTwoHundredFifty: "۱٬۲۵۰٬۰۰۰ تومان", // \u06F1\u066C\u06F2\u06F5\u06F0\u066C\u06F0\u06F0\u06F0 \u062A\u0648\u0645\u0627\u0646 (thousands: U+066C)
    zero: "۰ تومان",
    nineHundredNinetyNine: "۹۹۹ تومان",
    oneThousand: "۱٬۰۰۰ تومان", // \u06F1\u066C\u06F0\u06F0\u06F0 \u062A\u0648\u0645\u0627\u0646 (thousands: U+066C)
  },
  number: {
    roundedDecimal: "۱٬۲۳۵", // \u06F1\u066C\u06F2\u06F3\u06F5 (thousands: U+066C)
    zero: "۰",
    largeInteger: "۱٬۲۳۴٬۵۶۷", // \u06F1\u066C\u06F2\u06F3\u06F4\u066C\u06F5\u06F6\u06F7 (thousands: U+066C)
    negativeFive: "\u200e\u2212۵", // U+200E + '-' + U+06F5 (exact minus/directional mark depends on ICU version)
  },
  paddedNumber: {
    one: "۰۱",
    twelve: "۱۲",
  },
  date: {
    nowruz1405: "۱ فروردین ۱۴۰۵", // Assumes UTC or Asia/Tehran local timezone on host
    nullValue: "",
    undefinedValue: "",
    invalid: "",
  },
  relative: {
    fiveMinutesAgo: "۵ دقیقه پیش",
    nullValue: "",
    undefinedValue: "",
    invalid: "",
  },
} as const;

test("formatMoney formats numbers with fa-IR digits, U+066C grouping, and تومان suffix", () => {
  assert.equal(formatMoney(1_250_000), EXPECTED.money.oneMillionTwoHundredFifty);
  assert.equal(formatMoney(0), EXPECTED.money.zero);
  assert.equal(formatMoney(999), EXPECTED.money.nineHundredNinetyNine);
  assert.equal(formatMoney(1000), EXPECTED.money.oneThousand);
});

test("formatNumber rounds to whole integers and formats with fa-IR digits", () => {
  assert.equal(formatNumber(1234.6), EXPECTED.number.roundedDecimal);
  assert.equal(formatNumber(0), EXPECTED.number.zero);
  assert.equal(formatNumber(1234567), EXPECTED.number.largeInteger);
  assert.equal(formatNumber(-5), EXPECTED.number.negativeFive);
});

test("formatDate formats valid ISO strings in Persian calendar and returns empty string for empty/invalid inputs", () => {
  assert.equal(formatDate("2026-03-21T00:00:00.000Z"), EXPECTED.date.nowruz1405);
  assert.equal(formatDate(null), EXPECTED.date.nullValue);
  assert.equal(formatDate(undefined), EXPECTED.date.undefinedValue);
  assert.equal(formatDate("not-a-date"), EXPECTED.date.invalid);
});

test("formatRelative formats relative time with explicit now and returns empty string for empty/invalid inputs", () => {
  assert.equal(
    formatRelative("2026-03-21T12:00:00.000Z", "2026-03-21T12:05:00.000Z"),
    EXPECTED.relative.fiveMinutesAgo,
  );
  assert.equal(formatRelative(null), EXPECTED.relative.nullValue);
  assert.equal(formatRelative(undefined), EXPECTED.relative.undefinedValue);
  assert.equal(formatRelative("not-a-date"), EXPECTED.relative.invalid);
});

test("formatMoney never throws for values outside the canonical money range", () => {
  assert.equal(formatMoney(1234.6), "۱٬۲۳۵ تومان");
  assert.equal(formatMoney(0.4), "۰ تومان");
  assert.equal(formatMoney(-5000), "\u200e\u2212۵٬۰۰۰ تومان");
  assert.equal(formatMoney(Number.NaN), "ناعدد تومان");
});

test("formatPaddedNumber zero-pads fa-IR integers without grouping", () => {
  assert.equal(formatPaddedNumber(1, 2), EXPECTED.paddedNumber.one);
  assert.equal(formatPaddedNumber(12, 2), EXPECTED.paddedNumber.twelve);
});

test("formatDecimal renders Persian digits with the given fraction digits", () => {
  assert.equal(formatDecimal(4.3, 1), "۴٫۳");
  assert.equal(formatDecimal(4.25, 1), "۴٫۳");
});
