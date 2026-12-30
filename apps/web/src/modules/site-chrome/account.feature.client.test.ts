import assert from "node:assert/strict";
import test, { after } from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { signedInEvent, signedOutEvent } from "@/shared/lib";

import { useSiteChromeAccount } from "./account.feature.client";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = (await import(bunTestSpecifier)) as { mock: ModuleMocker };
const currentUser = { ...(await import("@/shared/lib/current-user.service.client")) };

// The other test files of the process get the real one back.
after(() => {
  mock.module("@/shared/lib/current-user.service.client", () => currentUser);
});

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

/** Calls that wait until the test answers them, the oldest first. */
function waitingAnswers() {
  const waiting: ((answer: unknown) => void)[] = [];

  return { answers: { "GET /auth/me": () => new Promise((resolve) => waiting.push(resolve)) }, answer: (value: unknown) => waiting.shift()?.(value) };
}

test("a name that comes after the sign-out does not come back into the header", async () => {
  const { answer, answers } = waitingAnswers();
  const page = await runFeature(useSiteChromeAccount, { answers, cookie: member });

  await page.act(() => window.dispatchEvent(new Event(signedOutEvent)));
  await page.act(() => answer({ displayName: "مریم", id: 1 }));

  assert.equal(page.now.userName, null);
  await page.close();
});

test("a header that is gone changes nothing with a late answer", async () => {
  const { answer, answers } = waitingAnswers();
  const page = await runFeature(useSiteChromeAccount, { answers, cookie: member });

  await page.close();
  answer({ displayName: "مریم", id: 1 });
  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.equal(page.now.userName, null);
});

test("a refusal from before a sign-in does not take away the name of who signed in meanwhile", async () => {
  // A tab forgets the call from before the sign-in; its own test shows that. Here each reading is a call of its own.
  const readings: PromiseWithResolvers<{ displayName: string }>[] = [];

  mock.module("@/shared/lib/current-user.service.client", () => ({
    fetchCurrentUser: () => {
      const reading = Promise.withResolvers<{ displayName: string }>();

      readings.push(reading);

      return reading.promise;
    },
  }));
  const page = await runFeature(useSiteChromeAccount, { cookie: member });

  await page.act(() => window.dispatchEvent(new Event(signedInEvent)));
  assert.equal(readings.length, 2);
  await page.act(() => readings[1]?.resolve({ displayName: "مریم" }));
  assert.equal(page.now.userName, "مریم");
  await page.act(() => readings[0]?.reject(new Error("The session ended.")));

  assert.equal(page.now.userName, "مریم");
  await page.close();
});
