import assert from "node:assert/strict";
import test from "node:test";

import { orderTimes, tehranMoment } from "./order-schedule";

const now = new Date("2026-12-27T05:00:00.000Z");
const iso = (moment: Date) => moment.toISOString();

test("a moment of the demo is a day before the run at an hour of Tehran", () => {
  // Half past eight in the morning in Tehran is five o'clock UTC.
  assert.equal(iso(tehranMoment(now, 3, 14.5)), "2026-12-24T11:00:00.000Z");
  assert.equal(iso(tehranMoment(now, 0, 0)), "2026-12-26T20:30:00.000Z");
});

test("the shop works on an order in the daytime after its placement, and the parcel takes as long as its carrier", () => {
  const placedAt = tehranMoment(now, 10, 21);
  const post = orderTimes(placedAt, "post");

  assert.equal(iso(post.paid), "2026-12-17T17:36:00.000Z");
  assert.equal(iso(post.processing), iso(tehranMoment(now, 9, 9.75)));
  assert.equal(iso(post.shipped), iso(tehranMoment(now, 9, 15.25)));
  assert.equal(iso(post.delivered), iso(tehranMoment(now, 6, 12.5)));
  assert.equal(iso(orderTimes(placedAt, "tipax").delivered), iso(tehranMoment(now, 7, 12.5)));
  assert.equal(iso(orderTimes(placedAt, "courier").delivered), iso(tehranMoment(now, 9, 18.5)));
});
