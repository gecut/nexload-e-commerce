import assert from "node:assert/strict";
import test from "node:test";

import { withSeedClock } from "./seed-clock";

const RealDate = Date;

test("inside the clock the present is the chosen moment and it keeps running", async () => {
  await withSeedClock(async (clock) => {
    clock.moveTo(new Date("2026-03-01T08:00:00.000Z"));
    const first = Date.now();
    await new Promise((resolve) => { setTimeout(resolve, 5); });

    assert.equal(new Date().toISOString().slice(0, 16), "2026-03-01T08:00");
    assert.ok(Date.now() > first);
  });
});

test("a given date and the type of a date stay as they are", async () => {
  const before = new Date("2020-05-05T00:00:00.000Z");

  await withSeedClock(async (clock) => {
    clock.moveTo(new Date("2026-03-01T08:00:00.000Z"));

    assert.equal(new Date(0).toISOString(), "1970-01-01T00:00:00.000Z");
    assert.equal(Date.parse("2026-01-01T00:00:00.000Z"), Date.UTC(2026, 0, 1));
    assert.ok(before instanceof Date);
    assert.ok(new Date() instanceof RealDate);
  });
});

test("the real time is back after the work, also when the work fails", async () => {
  await assert.rejects(withSeedClock(async (clock) => {
    clock.moveTo(new Date("2026-03-01T08:00:00.000Z"));
    throw new Error("failed on purpose");
  }), /failed on purpose/u);

  assert.equal(Date, RealDate);
  assert.ok(Date.now() > Date.UTC(2026, 10, 1));
});
