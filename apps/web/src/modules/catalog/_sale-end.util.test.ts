import assert from "node:assert/strict";
import test from "node:test";

import { saleEndText } from "./_sale-end.util";

test("the end is named by weekday, day, month and the hour in Tehran", () => {
  assert.equal(saleEndText("2026-12-29T14:30:00.000Z"), "تا سه‌شنبه ۸ دی، ساعت ۱۸");
  assert.equal(saleEndText("2026-12-29T15:15:00.000Z"), "تا سه‌شنبه ۸ دی، ساعت ۱۸:۴۵");
});

test("an end at midnight names the last day of the sale, not the day after it", () => {
  assert.equal(saleEndText("2026-12-28T20:30:00.000Z"), "تا پایان دوشنبه ۷ دی");
});
