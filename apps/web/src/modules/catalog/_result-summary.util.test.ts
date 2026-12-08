import assert from "node:assert/strict";
import test from "node:test";

import { resultSummary } from "./_result-summary.util";

const stops = [{ quantity: 6 }, { quantity: 12 }, { quantity: 24 }];

test("the whole shop at a single unit names the count and the base price", () => {
  assert.deepEqual(
    resultSummary({ categoryTitle: null, quantity: 1, stops, totalItems: 60 }),
    { count: "۶۰ مدل", detail: "قیمت تکی" },
  );
});

test("a category and a quantity stop join the count", () => {
  assert.deepEqual(
    resultSummary({
      categoryTitle: "کلاه",
      quantity: 24,
      stops,
      totalItems: 60,
    }),
    { count: "۶۰ مدل کلاه", detail: "قیمت برای ۲۴+ عدد" },
  );
});

test("a quantity between two stops names the stop the ruler shows", () => {
  assert.equal(
    resultSummary({ categoryTitle: null, quantity: 10, stops, totalItems: 3 })
      .detail,
    "قیمت برای ۶+ عدد",
  );
});

test("without quantity stops the summary has no price detail", () => {
  assert.equal(
    resultSummary({
      categoryTitle: null,
      quantity: 6,
      stops: [],
      totalItems: 3,
    }).detail,
    null,
  );
});
