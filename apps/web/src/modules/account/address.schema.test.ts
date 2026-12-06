import assert from "node:assert/strict";
import test from "node:test";

import type { AccountAddress } from "./profile.types";

import {
  addressFormFieldErrors,
  addressFormSchema,
  addressFormValues,
  toAddressPayload,
} from "./address.schema";

const validInput = {
  addressLine: "خیابان آزادی، کوچه ۱۲",
  city: "تهران",
  label: "",
  plaque: "۱۴",
  postalCode: "۱۲۳۴۵-۶۷۸۹۰",
  province: "تهران",
  recipientFirstName: " علی ",
  recipientLastName: "محمدی",
  recipientPhone: "۰۹۱۲ ۳۴۵ ۶۷۸۹",
  unit: "",
};

function issueMessage(input: unknown, path: string): string | undefined {
  const result = addressFormSchema.safeParse(input);

  assert.ok(!result.success, "the input is rejected");

  return result.error.issues.find((issue) => issue.path[0] === path)?.message;
}

test("a Persian phone and a dashed Persian postal code parse to canonical values", () => {
  const parsed = addressFormSchema.parse(validInput);

  assert.equal(parsed.recipientPhone, "+989123456789");
  assert.equal(parsed.postalCode, "1234567890");
  assert.equal(parsed.recipientFirstName, "علی");
});

test("a 9-digit postal code fails with the SDK's Persian message", () => {
  assert.equal(
    issueMessage({ ...validInput, postalCode: "۱۲۳۴۵۶۷۸۹" }, "postalCode"),
    "کد پستی معتبر نیست.",
  );
});

test("a province outside the list fails", () => {
  assert.equal(
    issueMessage({ ...validInput, province: "تهرانک" }, "province"),
    "استان را از فهرست انتخاب کنید.",
  );
});

test("an empty first name fails with a Persian message", () => {
  assert.equal(
    issueMessage({ ...validInput, recipientFirstName: "  " }, "recipientFirstName"),
    "نام گیرنده را وارد کنید.",
  );
});

test("a 101-character first name fails with the Persian bound message", () => {
  assert.equal(
    issueMessage({ ...validInput, recipientFirstName: "ا".repeat(101) }, "recipientFirstName"),
    "نام گیرنده حداکثر ۱۰۰ نویسه است.",
  );
});

test("a 4-character address line fails with the Persian minimum message", () => {
  assert.equal(
    issueMessage({ ...validInput, addressLine: "خیاب" }, "addressLine"),
    "نشانی باید دست‌کم ۵ نویسه باشد.",
  );
});

test("a 21-character plaque fails with the Persian bound message", () => {
  assert.equal(
    issueMessage({ ...validInput, plaque: "1".repeat(21) }, "plaque"),
    "پلاک حداکثر ۲۰ نویسه است.",
  );
});

test("the field errors keep one message per invalid field", () => {
  const result = addressFormSchema.safeParse({
    ...validInput,
    postalCode: "۱۲۳",
    recipientFirstName: "",
  });

  assert.ok(!result.success, "the input is rejected");
  assert.deepEqual(addressFormFieldErrors(result.error), {
    postalCode: "کد پستی معتبر نیست.",
    recipientFirstName: "نام گیرنده را وارد کنید.",
  });
});

test("the payload carries both the legacy and the snapshot keys", () => {
  assert.deepEqual(toAddressPayload(addressFormSchema.parse(validInput)), {
    addressLine: "خیابان آزادی، کوچه ۱۲",
    city: "تهران",
    fullAddress: "خیابان آزادی، کوچه ۱۲",
    label: null,
    phone: "+989123456789",
    plaque: "۱۴",
    postalCode: "1234567890",
    province: "تهران",
    receiverName: "علی محمدی",
    recipientFirstName: "علی",
    recipientLastName: "محمدی",
    recipientPhone: "+989123456789",
    unit: null,
  });
});

test("the payload keeps a filled label and unit", () => {
  const payload = toAddressPayload(
    addressFormSchema.parse({ ...validInput, label: " خانه ", unit: "۳" }),
  );

  assert.equal(payload.label, "خانه");
  assert.equal(payload.unit, "۳");
});

const legacyAddress = {
  city: "شیراز",
  fullAddress: "بلوار زند، پلاک ۸",
  id: 7,
  isDefault: false,
  label: null,
  phone: "+989121112233",
  postalCode: "7134567890",
  province: "فارس قدیم",
  receiverName: "سارا رضایی نژاد",
} as AccountAddress;

test("a legacy address prefills by splitting the name and asks for the province again", () => {
  assert.deepEqual(addressFormValues(legacyAddress), {
    addressLine: "بلوار زند، پلاک ۸",
    city: "شیراز",
    label: "",
    plaque: "",
    postalCode: "7134567890",
    province: "",
    recipientFirstName: "سارا",
    recipientLastName: "رضایی نژاد",
    recipientPhone: "+989121112233",
    unit: "",
  });
});

test("a snapshot address prefills from its explicit keys and resolves the province", () => {
  const values = addressFormValues({
    ...legacyAddress,
    addressLine: "خیابان حافظ",
    plaque: "۲",
    province: "fars",
    recipientFirstName: "سارا",
    recipientLastName: "رضایی",
    unit: "۵",
  } as AccountAddress);

  assert.equal(values.province, "فارس");
  assert.equal(values.recipientLastName, "رضایی");
  assert.equal(values.addressLine, "خیابان حافظ");
  assert.equal(values.plaque, "۲");
  assert.equal(values.unit, "۵");
});

test("an empty form starts blank", () => {
  assert.equal(addressFormValues(null).province, "");
});
