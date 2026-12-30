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

test("a phone number with a digit too many is refused and not cut to another number", async () => {
  const page = await runFeature(() => useInquiryContactForm("پرسش"), { answers: {} });

  await page.act(({ set }) => {
    set("fullName", "مریم");
    set("message", "سلام");
  });
  for (const phone of ["091234567890", "0989123456789", "09123456789 09351112233"]) {
    await page.act(({ set }) => set("phone", phone));
    await page.act(({ submit }) => submit());
    assert.equal(page.now.errors.phone, "شماره همراه معتبر نیست.");
  }

  assert.deepEqual(page.calls, []);
  await page.close();
});

test("every wrong field is named and nothing is sent; a changed field loses only its own error", async () => {
  const page = await run({});

  await page.act(({ set }) => {
    set("email", "maryam@example");
    set("fullName", "   ");
    set("message", " ab ");
    set("phone", "123");
  });
  await page.act(({ submit }) => submit());
  assert.deepEqual(page.now.errors, {
    email: "ایمیل درست نیست.",
    fullName: "نام و نام خانوادگی را وارد کنید.",
    message: "متن باید دست‌کم ۳ نویسه باشد.",
    phone: "شماره همراه معتبر نیست.",
    subject: "موضوع را وارد کنید.",
  });
  assert.equal(page.now.notice, null);
  assert.deepEqual(page.calls, []);

  await page.act(({ set }) => set("phone", "0912"));
  assert.equal(page.now.errors.phone, undefined);
  assert.equal(page.now.errors.subject, "موضوع را وارد کنید.");
  await page.close();
});

test("the spaces around what was written are not sent", async () => {
  const page = await run({ "POST /inquiries/contact": { inquiryId: 1, received: true } }, " پرسش ");

  await page.act(({ set }) => {
    set("email", " maryam@example.com ");
    set("fullName", "مریم ");
    set("message", " سلام");
    set("phone", "09123456789");
  });
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.calls[0]?.body, { email: "maryam@example.com", fullName: "مریم", message: "سلام", phone: "09123456789", subject: "پرسش" });
  await page.close();
});

test("a refused message says why and stays in the form", async () => {
  const page = await run({ "POST /inquiries/contact": refusal(429, "TOO_MANY_REQUESTS", "کمی بعد دوباره تلاش کنید.") }, "پرسش");

  await page.act(({ set }) => {
    set("fullName", "مریم");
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

test("the form is pending until the shop answers, and a second press sends nothing", async () => {
  let answer: (value: unknown) => void = () => undefined;
  const page = await run({ "POST /inquiries/contact": () => new Promise((resolve) => { answer = resolve; }) }, "پرسش");

  await page.act(({ set }) => {
    set("fullName", "مریم");
    set("message", "سلام");
    set("phone", "09123456789");
  });
  await page.act(({ submit }) => submit());
  assert.equal(page.now.isPending, true);
  assert.equal(page.now.notice, null);
  await page.act(({ submit }) => submit());
  assert.equal(page.calls.length, 1);

  await page.act(() => answer({ inquiryId: 1, received: true }));
  assert.equal(page.now.isPending, false);
  await page.close();
});
