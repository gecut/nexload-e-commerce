import assert from "node:assert/strict";
import test from "node:test";

import { apiContract } from "@repo/contracts/api";

import { inquiryBounds } from "./_bounds.constants";
import { inquiryErrors, type InquiryValues } from "./_errors.util";

const contact = { email: "", fullName: "مریم", message: "سلام", phone: "09123456789", subject: "پرسش" };
const supplier = {
  businessName: "کارگاه نمونه",
  city: "تهران",
  email: "",
  fullName: "مریم",
  message: "سلام",
  monthlyCapacity: "",
  phone: "09123456789",
  productCategories: "کلاه",
  website: "",
};
const contactContract = apiContract.inquiries.submitContact["~orpc"].inputSchema;
const supplierContract = apiContract.inquiries.submitSupplierApplication["~orpc"].inputSchema;

/** Whether the shop takes the value, and what the form says about it. */
function answers(field: keyof InquiryValues, value: string) {
  const isOfContact = field in contact;
  const values = { ...(isOfContact ? contact : supplier), [field]: value };
  const contract = isOfContact ? contactContract : supplierContract;

  return [contract?.safeParse(values).success, inquiryErrors(values)[field]];
}

test("a complete form of each kind has no error", () => {
  assert.deepEqual(inquiryErrors(contact), {});
  assert.deepEqual(inquiryErrors(supplier), {});
});

test("an empty form names every field that is required, and only the fields that it has", () => {
  assert.deepEqual(inquiryErrors({ email: "", fullName: "", message: "", phone: "", subject: "" }), {
    fullName: "نام و نام خانوادگی را وارد کنید.",
    message: "متن را وارد کنید.",
    phone: "شماره همراه را وارد کنید.",
    subject: "موضوع را وارد کنید.",
  });
});

test("the longest text of each field is the one of the contract", () => {
  const longest = {
    businessName: [180, "نام مجموعه حداکثر ۱۸۰ نویسه است."],
    city: [120, "نام شهر حداکثر ۱۲۰ نویسه است."],
    fullName: [160, "نام و نام خانوادگی حداکثر ۱۶۰ نویسه است."],
    message: [4_000, "متن حداکثر ۴٬۰۰۰ نویسه است."],
    monthlyCapacity: [120, "ظرفیت ماهانه حداکثر ۱۲۰ نویسه است."],
    productCategories: [1_000, "گروه محصولات حداکثر ۱٬۰۰۰ نویسه است."],
    subject: [180, "موضوع حداکثر ۱۸۰ نویسه است."],
  } as const;

  for (const field of Object.keys(longest) as Array<keyof typeof longest>) {
    const [length, error] = longest[field];

    assert.equal(inquiryBounds[field].maxLength, length, field);
    assert.deepEqual(answers(field, "a".repeat(length)), [true, undefined], field);
    assert.deepEqual(answers(field, "a".repeat(length + 1)), [false, error], field);
  }
});

test("the longest email and web address are the ones of the contract", () => {
  const email = (length: number) => `${"a".repeat(length - 12)}@example.com`;
  const website = (length: number) => `https://example.com/${"a".repeat(length - 20)}`;

  assert.deepEqual(answers("email", email(320)), [true, undefined]);
  assert.deepEqual(answers("email", email(321)), [false, "ایمیل حداکثر ۳۲۰ نویسه است."]);
  assert.deepEqual(answers("website", website(500)), [true, undefined]);
  assert.deepEqual(answers("website", website(501)), [false, "نشانی وب‌سایت حداکثر ۵۰۰ نویسه است."]);
});

test("the shortest text of a field is the one of the contract", () => {
  const shortest = {
    businessName: "نام مجموعه باید دست‌کم ۲ نویسه باشد.",
    city: "نام شهر باید دست‌کم ۲ نویسه باشد.",
    productCategories: "گروه محصولات باید دست‌کم ۲ نویسه باشد.",
    subject: "موضوع باید دست‌کم ۲ نویسه باشد.",
  } as const;

  for (const [field, error] of Object.entries(shortest)) {
    assert.deepEqual(answers(field as keyof typeof shortest, "ab"), [true, undefined], field);
    assert.deepEqual(answers(field as keyof typeof shortest, "a"), [false, error], field);
  }
  // The form asks for more words than the contract does.
  assert.equal(answers("message", "ab")[1], "متن باید دست‌کم ۳ نویسه باشد.");
});

test("an email or a web address is wrong exactly when the shop would refuse it", () => {
  const wrongEmail = "ایمیل درست نیست.";
  const wrongWebsite = "نشانی وب‌سایت درست نیست. آن را کامل و با https:// بنویسید.";

  for (const email of ["maryam@example.com", "m.rezaei+shop@mail.example.co", "o'neil_1@ex-ample.ir"])
    assert.deepEqual(answers("email", email), [true, undefined], email);
  for (const email of ["maryam", "maryam@example", "a..b@example.com", ".a@example.com", "a.@example.com", "a@-example.com", "a@example.c", "م@example.com", "a%b@example.com"])
    assert.deepEqual(answers("email", email), [false, wrongEmail], email);
  for (const website of ["https://example.com", "http://example.com/catalog?page=1", "https://مثال.com"])
    assert.deepEqual(answers("website", website), [true, undefined], website);
  for (const website of ["example.com", "https://", "کاتالوگ"])
    assert.deepEqual(answers("website", website), [false, wrongWebsite], website);
});
