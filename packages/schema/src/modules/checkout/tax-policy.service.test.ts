import assert from "node:assert/strict";
import test from "node:test";

import { computeVat, } from "./tax-policy.service";

const exclusive = { enabled: true, pricesIncludeTax: false, rateBasisPoints: 1_000, };

test("computeVat returns zeros when tax is disabled", () => {
  assert.deepEqual(computeVat({ taxableAmount: 76_608_000, tax: { ...exclusive, enabled: false, }, }),
    { addedToTotal: 0, taxAmount: 0, snapshot: null, });
});

test("computeVat adds exclusive tax", () => {
  assert.deepEqual(computeVat({ taxableAmount: 76_608_000, tax: exclusive, }),
    { addedToTotal: 7_660_800, taxAmount: 7_660_800, snapshot: { pricesIncludeTax: false, rateBasisPoints: 1_000, }, });
});

test("computeVat extracts inclusive tax", () => {
  assert.deepEqual(computeVat({ taxableAmount: 11_000, tax: { ...exclusive, pricesIncludeTax: true, }, }),
    { addedToTotal: 0, taxAmount: 1_000, snapshot: { pricesIncludeTax: true, rateBasisPoints: 1_000, }, });
});

test("computeVat returns zeros for a zero rate", () => {
  assert.deepEqual(computeVat({ taxableAmount: 11_000, tax: { ...exclusive, rateBasisPoints: 0, }, }),
    { addedToTotal: 0, taxAmount: 0, snapshot: null, });
});

test("computeVat rejects unsafe arithmetic", () => {
  assert.throws(() => computeVat({ taxableAmount: Number.MAX_SAFE_INTEGER, tax: exclusive, }), /TAX_INPUT_UNSAFE/);
});
