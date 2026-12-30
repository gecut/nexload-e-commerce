import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { useCallback, useRef } from "react";

import { usePaymentVisit } from "./payment-visit.feature.client";

const run = () => runFeature(() => {
  const comebacks = useRef(0);
  const visit = usePaymentVisit(useCallback(() => {
    comebacks.current += 1;
  }, []));

  return { ...visit, comebacks: () => comebacks.current };
});
const comeBack = () => window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));

test("one press at a time, and another one after the end", async () => {
  const page = await run();
  const taken: boolean[] = [];

  await page.act(({ begin }) => taken.push(begin(), begin()));
  assert.equal(page.now.isPending, true);
  await page.act(({ end }) => end());
  assert.equal(page.now.isPending, false);
  await page.act(({ begin }) => taken.push(begin()));

  assert.deepEqual(taken, [true, false, true]);
  await page.close();
});

test("the wait lasts on the way to the gateway and ends with the way back, which runs once", async () => {
  const page = await run();

  await page.act(({ begin, leaveFor }) => {
    begin();
    leaveFor("https://gateway.test/1");
  });
  assert.deepEqual(page.left, ["https://gateway.test/1"]);
  assert.equal(page.now.isPending, true);
  await page.act(comeBack);
  await page.act(comeBack);

  assert.equal(page.now.isPending, false);
  assert.equal(page.now.comebacks(), 1);
  await page.close();
});

test("a page that comes back before the answer keeps waiting for it", async () => {
  const page = await run();

  await page.act(({ begin }) => begin());
  await page.act(comeBack);

  assert.equal(page.now.isPending, true);
  assert.equal(page.now.comebacks(), 0);
  await page.close();
});
