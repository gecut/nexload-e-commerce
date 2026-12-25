import assert from "node:assert/strict";
import test from "node:test";

import {
  canonicalCardNumber,
  canonicalSheba,
  iranianMobileField,
  normalizeIranianMobile,
  postalCodeField
} from "./semantic-fields.util";

const INVALID_MOBILE = { message: "شماره موبایل معتبر نیست.", };
const INVALID_POSTAL_CODE = { message: "کد پستی درست نیست. ۱۰ رقم کد پستی واقعی را بنویسید.", };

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
  assert.equal(postalCodeField().schema.parse("‎1234567890"), "1234567890");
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

test("iranianMobileField reports a refused number as one issue with the Persian message", () => {
  for (const options of [{}, { nullable: true, }]) {
    for (const input of ["0912123456", "9121234567", "abc", ""]) {
      const { error, success, } = iranianMobileField(options).schema.safeParse(input);

      assert.equal(success, false);
      assert.deepEqual(error.issues.map(({ message, }) => message), [INVALID_MOBILE.message]);
    }
  }
});

test("postalCodeField reports a refused code as one issue with the Persian message", () => {
  for (const options of [{}, { nullable: true, }]) {
    for (const input of ["12", "1111111111", "123456789", "12345678901", ""]) {
      const { error, success, } = postalCodeField(options).schema.safeParse(input);

      assert.equal(success, false);
      assert.deepEqual(error.issues.map(({ message, }) => message), [INVALID_POSTAL_CODE.message]);
    }
  }
});

test("mobile and postal code fields give the normalized form, and null only when nullable", () => {
  for (const options of [{}, { nullable: true, }]) {
    assert.equal(iranianMobileField(options).schema.parse(" ۰۹۱۲۱۲۳۴۵۶۷ "), "+989121234567");
    assert.equal(postalCodeField(options).schema.parse(" ۱۲۳۴۵-۶۷۸۹۰ "), "1234567890");
    assert.equal(postalCodeField(options).schema.parse("12345 67890"), "1234567890");
  }
  assert.equal(iranianMobileField({ nullable: true, }).schema.parse(null), null);
  assert.equal(postalCodeField({ nullable: true, }).schema.parse(null), null);
  assert.equal(iranianMobileField().schema.safeParse(null).success, false);
  assert.equal(postalCodeField().schema.safeParse(null).success, false);
});
