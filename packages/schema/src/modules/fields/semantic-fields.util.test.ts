import assert from "node:assert/strict";
import test from "node:test";

import {
  canonicalCardNumber,
  canonicalSheba,
  normalizeIranianMobile,
  normalizePostalCode
} from "./semantic-fields.util";

const INVALID_MOBILE = { message: "شماره همراه معتبر نیست.", };
const INVALID_POSTAL_CODE = { message: "کدپستی باید ۱۰ رقم معتبر باشد.", };

const mobiles: [string, string][] = [
  ["09121234567", "+989121234567"],
  ["+989121234567", "+989121234567"],
  ["+98 912 123 4567", "+989121234567"],
  ["00989121234567", "+989121234567"],
  ["989121234567", "+989121234567"],
  ["۰۹۱۲۱۲۳۴۵۶۷", "+989121234567"],
  ["٠٩١٢١٢٣٤٥٦٧", "+989121234567"],
  ["0912 123-4567", "+989121234567"],
];

test("normalizeIranianMobile returns the E.164 form", () => {
  for (const [input, expected] of mobiles) {
    assert.equal(normalizeIranianMobile(input), expected);
  }
});

test("normalizeIranianMobile rejects invalid numbers with the Persian message", () => {
  for (const input of ["0812123456", "0912123456", "abc", ""]) {
    assert.throws(() => normalizeIranianMobile(input), INVALID_MOBILE);
  }
});

test("normalizeIranianMobile rejects a bare national number without a prefix", () => {
  for (const input of [
    "9121234567",
    "9812345678",
    "(912) 123 4567",
    "-9121234567",
    "‎9121234567",
    "۹۱۲۱۲۳۴۵۶۷",
  ]) {
    assert.throws(() => normalizeIranianMobile(input), INVALID_MOBILE);
  }
});

test("SDK-owned cleaning widens accepted input: dots and invisible characters", () => {
  assert.equal(normalizeIranianMobile("0912.123.4567"), "+989121234567");
  assert.equal(normalizeIranianMobile("​09121234567"), "+989121234567");
  assert.equal(normalizePostalCode("‎1234567890"), "1234567890");
});

test("normalizePostalCode returns ten Latin digits", () => {
  assert.equal(normalizePostalCode("۱۲۳۴۵-۶۷۸۹۰"), "1234567890");
  assert.equal(normalizePostalCode("12345 67890"), "1234567890");
});

test("normalizePostalCode rejects ten equal digits and wrong lengths", () => {
  for (const input of ["1111111111", "123456789", "12345678901"]) {
    assert.throws(() => normalizePostalCode(input), INVALID_POSTAL_CODE);
  }
});

test("canonicalSheba stores the canonical form of a Persian-digit Sheba", () => {
  const { schema, } = canonicalSheba("sheba");

  assert.equal(schema.parse("IR۵۸۰۵۴۰۱۰۵۱۸۰۰۲۱۲۷۳۱۱۳۰۰۷"), "IR580540105180021273113007");
});

test("canonicalSheba nullable keeps null as null", () => {
  assert.equal(canonicalSheba("sheba", { nullable: true, }).schema.parse(null), null);
});

test("canonicalCardNumber stores sixteen Latin digits", () => {
  const { schema, } = canonicalCardNumber("cardNumber");

  assert.equal(schema.parse("٦٠٣٧-٩٩٧٥-٠٠٠٠-٠٠٠٦"), "6037997500000006");
});

test("canonicalCardNumber nullable keeps null as null", () => {
  assert.equal(canonicalCardNumber("cardNumber", { nullable: true, }).schema.parse(null), null);
});
