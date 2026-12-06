import assert from "node:assert/strict";
import test from "node:test";

import { singleFlight } from "./single-flight.util";

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, reject, resolve };
}

test("singleFlight runs once for overlapping calls and runs again after it settled", async () => {
  const runs: Array<ReturnType<typeof deferred<string>>> = [];
  const flight = singleFlight(() => {
    const next = deferred<string>();
    runs.push(next);

    return next.promise;
  });

  const first = flight();
  const second = flight();

  assert.equal(runs.length, 1);
  runs[0]?.resolve("paid");
  assert.deepEqual(await Promise.all([first, second]), ["paid", "paid"]);

  const third = flight();

  assert.equal(runs.length, 2);
  runs[1]?.resolve("again");
  assert.equal(await third, "again");
});

test("singleFlight shares a rejection and does not block the next call", async () => {
  let calls = 0;
  const failure = new Error("gateway down");
  const flight = singleFlight(async () => {
    calls += 1;
    if (calls === 1) throw failure;

    return "ok";
  });

  const first = flight();
  const second = flight();

  await assert.rejects(first, failure);
  await assert.rejects(second, failure);
  assert.equal(calls, 1);
  assert.equal(await flight(), "ok");
  assert.equal(calls, 2);
});
