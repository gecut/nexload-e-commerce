import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { signedOutEvent } from "@/shared/lib";

import type { ProfileOverviewData } from "./profile.types";

import { useAccountOverview } from "./overview.feature.client";

const overview = {
  addressCount: 1,
  latestOrder: null,
  unreadCount: 0,
  user: { displayName: "مریم رضایی", hasPassword: false, id: 1, phone: "+989120000000", requiresProfileCompletion: false },
  wishlistCount: 1,
} satisfies ProfileOverviewData;

const run = (answers: Record<string, unknown> = {}) => runFeature(() => useAccountOverview(overview), { answers });

/** Every time the page was told that the session ended, together with what the router had done by then. */
function signedOutNews(router: string[]) {
  const news: string[][] = [];

  window.addEventListener(signedOutEvent, () => void news.push([...router]));

  return news;
}

test("a member who signs out leaves for the home page, after the rest of the page was told", async () => {
  const page = await run({ "POST /auth/sign-out": { success: true } });
  const news = signedOutNews(page.router);

  await page.act(({ signOut }) => signOut.run());

  assert.deepEqual(page.calls.map(({ method, path }) => [method, path]), [["POST", "/auth/sign-out"]]);
  assert.deepEqual(news, [[]]);
  assert.deepEqual(page.router, ["push /"]);
  assert.equal(page.now.signOut.notice, null);
  assert.equal(page.now.signOut.isPending, false);
  await page.close();
});

test("a sign-out that failed is told, and the member stays on the page until another try works", async () => {
  let isDown = true;
  const page = await run({ "POST /auth/sign-out": () => (isDown ? refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.") : { success: true }) });
  const news = signedOutNews(page.router);

  await page.act(({ signOut }) => signOut.run());
  assert.deepEqual(page.now.signOut.notice, { text: "خروج انجام نشد و ممکن است هنوز در حساب خود باشید. دوباره تلاش کنید.", tone: "danger" });
  assert.equal(page.now.signOut.isPending, false);
  assert.deepEqual(news, []);
  assert.deepEqual(page.router, []);
  isDown = false;
  await page.act(({ signOut }) => signOut.run());

  assert.equal(page.now.signOut.notice, null);
  assert.deepEqual(page.router, ["push /"]);
  await page.close();
});

test("signing out of a session that had ended before is no failure", async () => {
  const page = await run({ "POST /auth/sign-out": refusal(401, "UNAUTHORIZED", "ابتدا وارد شوید.") });

  await page.act(({ signOut }) => signOut.run());

  assert.equal(page.now.signOut.notice, null);
  assert.deepEqual(page.router, ["push /"]);
  await page.close();
});

test("the sign-out button waits while the request is on its way", async () => {
  let answer = (_value: unknown) => {};
  const page = await run({ "POST /auth/sign-out": () => new Promise((resolve) => (answer = resolve)) });

  await page.act(({ signOut }) => signOut.run());
  assert.equal(page.now.signOut.isPending, true);
  assert.deepEqual(page.router, []);
  await page.act(() => answer({ success: true }));

  assert.equal(page.now.signOut.isPending, false);
  await page.close();
});

test("a change of one detail of the account shows at once and keeps the others", async () => {
  const page = await run();

  await page.act(({ updateUser }) => {
    updateUser({ displayName: "مریم احمدی" });
    updateUser({ phone: "+989121111111" });
  });
  await page.act(({ updateUser }) => updateUser({ hasPassword: true }));

  assert.deepEqual(page.now.data.user, { displayName: "مریم احمدی", hasPassword: true, id: 1, phone: "+989121111111", requiresProfileCompletion: false });
  assert.equal(page.now.data.addressCount, 1);
  await page.close();
});
