import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import { useResendTimer } from "./resend-timer.feature.client";

test("another code waits a minute, counted by the clock and not by the ticks of a sleeping page", async () => {
  const readClock = Date.now;
  let now = 1_000_000;
  const page = await runFeature(() => useResendTimer());
  const comeBack = async (at: number) => {
    now = at;
    await page.act(() => document.dispatchEvent(new Event("visibilitychange")));
  };

  Date.now = () => now;
  try {
    assert.equal(page.now.secondsLeft, 0);
    await page.act(({ start }) => start());
    assert.equal(page.now.secondsLeft, 60);
    await comeBack(1_045_200);
    assert.equal(page.now.secondsLeft, 15);
    await comeBack(1_060_000);
    assert.equal(page.now.secondsLeft, 0);
    // A new code starts the minute again.
    await page.act(({ start }) => start());
    assert.equal(page.now.secondsLeft, 60);
  } finally {
    Date.now = readClock;
  }
  await page.close();
});
