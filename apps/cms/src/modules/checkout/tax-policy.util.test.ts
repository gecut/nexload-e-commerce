import assert from "node:assert/strict";
import test from "node:test";

import { computeTax, } from "./tax-policy.util";

const exclusive = { enabled: true, pricesIncludeTax: false, rateBasisPoints: 1_000, };
const inclusive = { enabled: true, pricesIncludeTax: true, rateBasisPoints: 1_000, };

test("computeTax returns zeros when tax is disabled", () => {
  assert.deepEqual(
    computeTax({ discountedSubtotal: 1_250_005, tax: { ...exclusive, enabled: false, }, }),
    { addedToTotal: 0, snapshot: null, taxAmount: 0, },
  );
});

test("computeTax rounds an exclusive half up", () => {
  assert.deepEqual(
    computeTax({ discountedSubtotal: 1_250_005, tax: exclusive, }),
    { addedToTotal: 125_001, snapshot: { pricesIncludeTax: false, rateBasisPoints: 1_000, }, taxAmount: 125_001, },
  );
});

test("computeTax rounds an exclusive below half down", () => {
  assert.deepEqual(
    computeTax({ discountedSubtotal: 1_250_004, tax: exclusive, }),
    { addedToTotal: 125_000, snapshot: { pricesIncludeTax: false, rateBasisPoints: 1_000, }, taxAmount: 125_000, },
  );
});

test("computeTax extracts an inclusive tax without adding it to the total", () => {
  assert.deepEqual(
    computeTax({ discountedSubtotal: 1_100_000, tax: inclusive, }),
    { addedToTotal: 0, snapshot: { pricesIncludeTax: true, rateBasisPoints: 1_000, }, taxAmount: 100_000, },
  );
});

test("computeTax returns zeros when the enabled rate is 0", () => {
  assert.deepEqual(
    computeTax({ discountedSubtotal: 1_250_005, tax: { ...exclusive, rateBasisPoints: 0, }, }),
    { addedToTotal: 0, snapshot: null, taxAmount: 0, },
  );
});
