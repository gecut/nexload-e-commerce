import assert from "node:assert/strict";
import test from "node:test";

import { lastPassedMoment, nextMomentDelay } from "./_passed-moment.util";

const start = "2026-12-20T08:30:00.000Z";
const end = "2026-12-25T20:30:00.000Z";
const startMs = Date.parse(start);
const endMs = Date.parse(end);

test("a moment counts from its first millisecond, not one earlier", () => {
  assert.equal(lastPassedMoment([start, end], startMs - 1), 0);
  assert.equal(lastPassedMoment([start, end], startMs), startMs);
  assert.equal(lastPassedMoment([start, end], endMs - 1), startMs);
  assert.equal(lastPassedMoment([end, start], endMs), endMs);
  assert.equal(lastPassedMoment([], endMs), 0);
});

test("the timer waits for the nearest moment ahead and stops after the last", () => {
  assert.equal(nextMomentDelay([end, start], startMs - 1_000), 1_000);
  assert.equal(nextMomentDelay([start, end], startMs), endMs - startMs);
  assert.equal(nextMomentDelay([start, end], endMs), null);
  assert.equal(nextMomentDelay([], startMs), null);
});

test("a moment months away never makes a timer that fires at once", () => {
  const delay = nextMomentDelay([end], endMs - 90 * 24 * 60 * 60 * 1_000);

  assert.equal(delay, 2_147_483_647);
});
