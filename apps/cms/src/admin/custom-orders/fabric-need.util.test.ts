import assert from "node:assert/strict";
import test from "node:test";

import { formatFabricNeed, formatOrderFabricNeeds } from "./fabric-need.util";

test("formatFabricNeed formats 4500cm with 4000cm bolt as one bolt plus five meters", () => {
  assert.equal(
    formatFabricNeed({ boltLengthCm: 4_000, consumptionCm: 500, quantity: 9 }),
    "۱ طاقه + ۵ متر",
  );
});

test("formatFabricNeed formats 8000cm with 4000cm bolt as two full bolts", () => {
  assert.equal(
    formatFabricNeed({ boltLengthCm: 4_000, consumptionCm: 500, quantity: 16 }),
    "۲ طاقه کامل",
  );
});

test("formatFabricNeed formats less than one bolt without bolt count", () => {
  assert.equal(
    formatFabricNeed({ boltLengthCm: 4_000, consumptionCm: 100, quantity: 12 }),
    "۱۲ متر",
  );
});

test("formatOrderFabricNeeds joins per-color fabric needs in Persian", () => {
  assert.equal(
    formatOrderFabricNeeds({
      boltLengthCm: 4_000,
      colors: [
        { quantity: 16, title: "مشکی" },
        { quantity: 13, title: "سفید" },
      ],
      consumptionCm: 500,
    }),
    // 13 * 500 = 6500cm -> 1 bolt + 25m
    "مشکی: ۲ طاقه کامل؛ سفید: ۱ طاقه + ۲۵ متر",
  );
});
