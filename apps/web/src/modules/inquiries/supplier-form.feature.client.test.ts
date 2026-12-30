import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { useInquirySupplierForm } from "./supplier-form.feature.client";

const run = (answers: Record<string, unknown>) => runFeature(useInquirySupplierForm, { answers });

test("an application reaches the shop with every field, and the form is empty after it", async () => {
  const page = await run({ "POST /inquiries/supplier": { inquiryId: 1, received: true } });

  await page.act(({ set }) => {
    set("businessName", "کارگاه نمونه");
    set("city", "تهران");
    set("fullName", "مریم");
    set("message", "سلام");
    set("monthlyCapacity", "۱۰۰");
    set("phone", "9123456789");
    set("productCategories", "کلاه");
    set("website", "https://example.com");
  });
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.calls, [{
    body: {
      businessName: "کارگاه نمونه",
      city: "تهران",
      email: "",
      fullName: "مریم",
      message: "سلام",
      monthlyCapacity: "۱۰۰",
      phone: "09123456789",
      productCategories: "کلاه",
      website: "https://example.com",
    },
    method: "POST",
    path: "/inquiries/supplier",
  }]);
  assert.deepEqual(page.now.notice, { text: "درخواست همکاری شما ثبت شد. نتیجه بررسی از طریق اطلاعات تماس اعلام می‌شود.", tone: "success" });
  assert.equal(page.now.values.businessName, "");
  assert.equal(page.now.values.phone, "");
  await page.close();
});

test("every wrong field is named and nothing is sent", async () => {
  const page = await run({});

  await page.act(({ set }) => set("website", "example.com"));
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.now.errors, {
    businessName: "نام مجموعه را وارد کنید.",
    city: "نام شهر را وارد کنید.",
    fullName: "نام و نام خانوادگی را وارد کنید.",
    message: "متن را وارد کنید.",
    phone: "شماره همراه را وارد کنید.",
    productCategories: "گروه محصولات را وارد کنید.",
    website: "نشانی وب‌سایت درست نیست. آن را کامل و با https:// بنویسید.",
  });
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a refused application says why and keeps what was written", async () => {
  const page = await run({ "POST /inquiries/supplier": refusal(429, "TOO_MANY_REQUESTS", "کمی بعد دوباره تلاش کنید.") });

  await page.act(({ set }) => {
    set("businessName", "کارگاه نمونه");
    set("city", "تهران");
    set("fullName", "مریم");
    set("message", "سلام");
    set("phone", "09123456789");
    set("productCategories", "کلاه");
    set("website", "https://example.com");
  });
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.now.notice, { text: "کمی بعد دوباره تلاش کنید.", tone: "danger" });
  assert.equal(page.now.values.website, "https://example.com");
  await page.close();
});
