import assert from "node:assert/strict";
import test from "node:test";

import { createLatestRequest } from "./_latest-request.util";

test("createLatestRequest keeps only the latest request current", () => {
  const latest = createLatestRequest();
  const first = latest.begin();
  const second = latest.begin();

  assert.equal(first(), false);
  assert.equal(second(), true);
});

test("createLatestRequest drops a slow earlier response after a later page loads", async () => {
  const latest = createLatestRequest();
  const applied: number[] = [];
  let finishFirst = () => {};
  const firstResponse = new Promise<void>((resolve) => { finishFirst = resolve; });

  const slow = (async () => {
    const isLatest = latest.begin();
    await firstResponse;
    if (isLatest()) applied.push(1);
  })();
  const fast = (async () => {
    const isLatest = latest.begin();
    await Promise.resolve();
    if (isLatest()) applied.push(2);
  })();

  await fast;
  finishFirst();
  await slow;

  assert.deepEqual(applied, [2]);
});
