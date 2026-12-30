import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { useAccountProfileName } from "./profile-name.feature.client";

async function run(answers: Record<string, unknown> = {}) {
  const updated: string[] = [];
  const page = await runFeature(() => useAccountProfileName({ onUpdated: (fullName) => void updated.push(fullName) }), { answers });

  return { page, updated };
}

test("a new name is saved without the spaces around it, and the form is empty again", async () => {
  const { page, updated } = await run({ "PATCH /customers/profile": { fullName: "مریم احمدی" } });

  await page.act(({ setFirstName, setLastName }) => {
    setFirstName(" مریم ");
    setLastName(" احمدی ");
  });
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.calls, [{ body: { firstName: "مریم", lastName: "احمدی" }, method: "PATCH", path: "/customers/profile" }]);
  assert.deepEqual(updated, ["مریم احمدی"]);
  assert.deepEqual([page.now.firstName, page.now.lastName], ["", ""]);
  assert.deepEqual(page.now.notice, { text: "نام شما به‌روز شد.", tone: "success" });
  // The header and the server tree show the name too.
  assert.deepEqual(page.router, ["refresh"]);
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("a name without a last name is not sent", async () => {
  const { page } = await run();

  await page.act(({ setFirstName, setLastName }) => {
    setFirstName("مریم");
    setLastName("  ");
  });
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.calls, []);
  assert.deepEqual(page.now.notice, { text: "نام و نام خانوادگی را وارد کنید.", tone: "danger" });
  assert.equal(page.now.firstName, "مریم");
  await page.close();
});

test("a refused name stays in the form and the reason is told", async () => {
  const { page, updated } = await run({ "PATCH /customers/profile": refusal(400, "BAD_REQUEST", "نام معتبر نیست.") });

  await page.act(({ setFirstName, setLastName }) => {
    setFirstName("مریم");
    setLastName("احمدی");
  });
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.now.notice, { text: "نام معتبر نیست.", tone: "danger" });
  assert.deepEqual([page.now.firstName, page.now.lastName], ["مریم", "احمدی"]);
  assert.deepEqual(updated, []);
  assert.deepEqual(page.router, []);
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("a name that is too long is not sent", async () => {
  const { page } = await run();

  await page.act(({ setFirstName, setLastName }) => {
    setFirstName("ا".repeat(101));
    setLastName("احمدی");
  });
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.calls, []);
  assert.deepEqual(page.now.notice, { text: "نام و نام خانوادگی هر کدام حداکثر ۱۰۰ نویسه است.", tone: "danger" });
  await page.close();
});

test("a second press while the name is saved sends nothing", async () => {
  const { page } = await run({ "PATCH /customers/profile": () => new Promise(() => {}) });

  await page.act(({ setFirstName, setLastName }) => {
    setFirstName("مریم");
    setLastName("احمدی");
  });
  await page.act(({ submit }) => submit());
  await page.act(({ submit }) => submit());

  assert.equal(page.calls.length, 1);
  await page.close();
});
