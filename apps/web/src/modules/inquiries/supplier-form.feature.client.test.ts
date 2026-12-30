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

test("a wrong phone number is named and nothing is sent", async () => {
  const page = await run({});

  await page.act(({ submit }) => submit());
  assert.ok(page.now.phoneError);
  assert.equal(page.calls.length, 0);
  await page.close();
});

test("a refused application says why and keeps what was written", async () => {
  const page = await run({ "POST /inquiries/supplier": refusal(400, "BAD_REQUEST", "نشانی وب‌سایت درست نیست.") });

  await page.act(({ set }) => {
    set("phone", "09123456789");
    set("website", "example");
  });
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.now.notice, { text: "نشانی وب‌سایت درست نیست.", tone: "danger" });
  assert.equal(page.now.values.website, "example");
  await page.close();
});
