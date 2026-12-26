import assert from "node:assert/strict";
import test from "node:test";

import { endOfTehranDay, startOfTehranDay } from "./tehran-day.util";

const lastSecondOfDay = new Date("2026-12-23T20:29:59Z");
const midnight = new Date("2026-12-23T20:30:00Z");

test("the last second before midnight in Tehran belongs to the day that ends", () => {
  assert.equal(startOfTehranDay(lastSecondOfDay).toISOString(), "2026-12-22T20:30:00.000Z");
});

test("midnight in Tehran starts the next day", () => {
  assert.equal(startOfTehranDay(midnight).toISOString(), "2026-12-23T20:30:00.000Z");
});

test("daysBack counts whole days back, and a negative one counts forward", () => {
  assert.equal(startOfTehranDay(midnight, 6).toISOString(), "2026-12-17T20:30:00.000Z");
  assert.equal(startOfTehranDay(midnight, 29).toISOString(), "2026-11-24T20:30:00.000Z");
  assert.equal(startOfTehranDay(midnight, -1).toISOString(), "2026-12-24T20:30:00.000Z");
});

test("a day in Tehran ends with its last millisecond, and that moment belongs to the same day", () => {
  const end = endOfTehranDay(new Date("2026-12-24T08:30:00.000Z"));

  assert.equal(end.toISOString(), "2026-12-24T20:29:59.999Z");
  assert.equal(endOfTehranDay(end).toISOString(), "2026-12-24T20:29:59.999Z");
});
