import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { useInquiryContactForm } from "./contact-form.feature.client";

const run = (answers: Record<string, unknown>, initialSubject = "") => runFeature(() => useInquiryContactForm(initialSubject), { answers });

test("a message reaches the shop with a checked phone number, and the form is empty for the next one", async () => {
  const page = await run({ "POST /inquiries/contact": { inquiryId: 1, received: true } }, "پرسش دربارهٔ ارسال");

  assert.equal(page.now.values.subject, "پرسش دربارهٔ ارسال");
  await page.act(({ set }) => {
    set("fullName", "مریم");
    set("phone", "۰۹۱۲۳۴۵۶۷۸۹");
    set("message", "سلام");
  });
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.calls, [{
    body: { email: "", fullName: "مریم", message: "سلام", phone: "09123456789", subject: "پرسش دربارهٔ ارسال" },
    method: "POST",
    path: "/inquiries/contact",
  }]);
  assert.deepEqual(page.now.notice, { text: "پیام شما ثبت شد. همکاران ما پس از بررسی با شما تماس می‌گیرند.", tone: "success" });
  assert.deepEqual(page.now.values, { email: "", fullName: "", message: "", phone: "", subject: "" });
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("a wrong phone number is named and nothing is sent, until the visitor writes another one", async () => {
  const page = await run({});

  await page.act(({ set }) => set("phone", "123"));
  await page.act(({ submit }) => submit());
  assert.ok(page.now.phoneError);
  assert.equal(page.calls.length, 0);

  await page.act(({ set }) => set("fullName", "مریم"));
  assert.ok(page.now.phoneError);
  await page.act(({ set }) => set("phone", "0912"));
  assert.equal(page.now.phoneError, undefined);
  await page.close();
});

test("a refused message says why and stays in the form", async () => {
  const page = await run({ "POST /inquiries/contact": refusal(429, "TOO_MANY_REQUESTS", "کمی بعد دوباره تلاش کنید.") });

  await page.act(({ set }) => {
    set("phone", "09123456789");
    set("message", "سلام");
  });
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.now.notice, { text: "کمی بعد دوباره تلاش کنید.", tone: "danger" });
  assert.equal(page.now.values.message, "سلام");
  assert.equal(page.now.values.phone, "09123456789");
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("the form is pending until the shop answers", async () => {
  let answer: (value: unknown) => void = () => undefined;
  const page = await run({ "POST /inquiries/contact": () => new Promise((resolve) => { answer = resolve; }) });

  await page.act(({ set }) => set("phone", "09123456789"));
  await page.act(({ submit }) => submit());
  assert.equal(page.now.isPending, true);
  assert.equal(page.now.notice, null);

  await page.act(() => answer({ inquiryId: 1, received: true }));
  assert.equal(page.now.isPending, false);
  await page.close();
});
