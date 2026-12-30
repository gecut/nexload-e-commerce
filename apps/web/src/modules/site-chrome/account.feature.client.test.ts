import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { signedInEvent, signedOutEvent } from "@/shared/lib";

import { useSiteChromeAccount } from "./account.feature.client";

const member = "nexload_sid_set=1";

test("a member reads their name in the header, and a guest reads none without a call", async () => {
  const page = await runFeature(useSiteChromeAccount, { answers: { "GET /auth/me": { displayName: "مریم", id: 1 } }, cookie: member });

  assert.equal(page.now.userName, "مریم");
  await page.close();
  const guest = await runFeature(useSiteChromeAccount);

  assert.equal(guest.now.userName, null);
  assert.deepEqual(guest.calls, []);
  await guest.close();
});

test("a member without a name still finds the account", async () => {
  const page = await runFeature(useSiteChromeAccount, { answers: { "GET /auth/me": { displayName: null, id: 1 } }, cookie: member });

  assert.equal(page.now.userName, "حساب من");
  await page.close();
});

test("the header follows a sign-in and a sign-out while the page stays open", async () => {
  const page = await runFeature(useSiteChromeAccount, { answers: { "GET /auth/me": { displayName: "مریم", id: 1 } } });

  await page.act(() => {
    document.cookie = member;
    window.dispatchEvent(new Event(signedInEvent));
  });
  assert.equal(page.now.userName, "مریم");
  assert.deepEqual(page.calls.map(({ method, path }) => `${method} ${path}`), ["GET /auth/me"]);

  await page.act(() => window.dispatchEvent(new Event(signedOutEvent)));
  assert.equal(page.now.userName, null);
  assert.equal(page.calls.length, 1);
  await page.close();
});

test("an ended session looks like a guest", async () => {
  const page = await runFeature(useSiteChromeAccount, { answers: { "GET /auth/me": refusal(401, "UNAUTHORIZED", "وارد شوید.") }, cookie: member });

  assert.equal(page.now.userName, null);
  await page.close();
});
