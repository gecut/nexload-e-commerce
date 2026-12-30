import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type * as CurrentUser from "./current-user.service.client";

import { signedInEvent } from "./signed-in.util";
import { signedOutEvent } from "./signed-out.util";

const member = "nexload_sid_set=1";
let tabs = 0;

/** A tab whose calls wait: `answer` gives the answer of the next one that waits. The reading lives as long as the tab. */
async function openTab(cookie = member) {
  const waiting: ((answer: unknown) => void)[] = [];
  const page = await runFeature(() => null, { answers: { "GET /auth/me": () => new Promise((resolve) => waiting.push(resolve)) }, cookie });

  tabs += 1;
  const { fetchCurrentUser } = await import(`./current-user.service.client.ts?tab=${tabs}`) as typeof CurrentUser;
  const names: string[] = [];
  const read = (reader: string) => page.act(() => fetchCurrentUser().then(
    ({ displayName }) => names.push(`${reader}: ${displayName}`),
    () => names.push(`${reader}: nobody`),
  ));

  return {
    answer: (value: unknown) => page.act(() => waiting.shift()?.(value)),
    names,
    page,
    read,
    tell: (event: string) => page.act(() => window.dispatchEvent(new Event(event))),
  };
}

test("readers at the same time share one call", async () => {
  const { answer, names, page, read } = await openTab();

  await read("header");
  await read("cart");
  assert.equal(page.calls.length, 1);
  await answer({ displayName: "مریم", id: 1 });

  assert.deepEqual(names, ["header: مریم", "cart: مریم"]);
  await page.close();
});

test("a reader after a sign-in does not get the refusal of a call from before it", async () => {
  const { answer, names, page, read, tell } = await openTab();

  await read("before");
  await tell(signedInEvent);
  await read("after");
  assert.equal(page.calls.length, 2);
  await answer(refusal(401, "UNAUTHORIZED", "وارد شوید."));
  // The end of the first call does not end the sharing of the second one.
  await read("later");
  assert.equal(page.calls.length, 2);
  await answer({ displayName: "مریم", id: 1 });

  assert.deepEqual(names, ["before: nobody", "after: مریم", "later: مریم"]);
  await page.close();
});

test("a reader after a sign-out finds nobody, although a call from before it is on its way", async () => {
  const { answer, names, page, read, tell } = await openTab();

  await read("before");
  document.cookie = "nexload_sid_set=; max-age=0";
  await tell(signedOutEvent);
  await read("after");
  assert.deepEqual(names, ["after: nobody"]);
  assert.equal(page.calls.length, 1);
  await answer({ displayName: "مریم", id: 1 });

  assert.deepEqual(names, ["after: nobody", "before: مریم"]);
  await page.close();
});
