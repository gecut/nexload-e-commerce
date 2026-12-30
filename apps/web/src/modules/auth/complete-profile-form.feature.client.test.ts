import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { useCompleteProfileForm } from "./complete-profile-form.feature.client";

const run = (answers: Record<string, unknown> = {}, url = "http://localhost:3000/auth/complete-profile") =>
  runFeature(() => useCompleteProfileForm(), { answers, url });

type Page = Awaited<ReturnType<typeof run>>;

const typeName = (page: Page, firstName: string, lastName: string) => page.act((name) => {
  name.setFirstName(firstName);
  name.setLastName(lastName);
});

const saved = { customerId: 5, fullName: "علی محمدی" };

test("a saved name reads the page again and then goes to the return address", async () => {
  const page = await run({ "POST /customers/profile": saved }, "http://localhost:3000/auth/complete-profile?return=%2Fcheckout");

  await typeName(page, "علی", "محمدی");
  await page.act((name) => name.save());

  assert.deepEqual(page.calls, [{ body: { firstName: "علی", lastName: "محمدی" }, method: "POST", path: "/customers/profile" }]);
  // The refresh comes first: the router may still keep the answer for a customer without a name.
  assert.deepEqual(page.router, ["refresh", "push /checkout"]);
  assert.equal(page.now.isPending, true);
  await page.close();
});

test("without a safe return address the customer goes to the profile", async () => {
  const page = await run({ "POST /customers/profile": saved }, "http://localhost:3000/auth/complete-profile?return=https%3A%2F%2Fevil.test");

  await typeName(page, "علی", "محمدی");
  await page.act((name) => name.save());

  assert.deepEqual(page.router, ["refresh", "push /profile"]);
  await page.close();
});

test("a name of spaces is not sent", async () => {
  const page = await run();

  await typeName(page, "علی", "  ");
  await page.act((name) => name.save());

  assert.deepEqual(page.now.notice, { text: "نام و نام خانوادگی را وارد کنید.", tone: "danger" });
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a refused name stays in the fields with the reason, and can be sent again", async () => {
  const page = await run({ "POST /customers/profile": refusal(503, "SERVICE_UNAVAILABLE", "فروشگاه پاسخ نمی‌دهد.") });

  await typeName(page, "علی", "محمدی");
  await page.act((name) => name.save());

  assert.deepEqual(page.now.notice, { text: "فروشگاه پاسخ نمی‌دهد.", tone: "danger" });
  assert.equal(page.now.firstName, "علی");
  assert.equal(page.now.lastName, "محمدی");
  assert.equal(page.now.isPending, false);
  assert.deepEqual(page.router, []);
  await page.close();
});

test("a name that is too long is not sent", async () => {
  const page = await run();

  await typeName(page, "علی", "ا".repeat(101));
  await page.act((name) => name.save());

  assert.deepEqual(page.now.notice, { text: "نام و نام خانوادگی هر کدام حداکثر ۱۰۰ نویسه است.", tone: "danger" });
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a second press while the name is saved sends nothing", async () => {
  const page = await run({ "POST /customers/profile": () => new Promise(() => {}) });

  await typeName(page, "علی", "محمدی");
  await page.act((name) => name.save());
  await page.act((name) => name.save());

  assert.equal(page.calls.length, 1);
  await page.close();
});
