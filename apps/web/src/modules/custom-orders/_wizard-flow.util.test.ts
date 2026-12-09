import assert from "node:assert/strict";
import test from "node:test";

import {
  boltNudge, isLightColor, quantityChoices } from "./_wizard-flow.util";

test("quantityChoices lists the minimum, then tiers above it", () => {
  const choices = quantityChoices(20, [
    { discountBasisPoints: 500, minimumQuantity: 100 },
    { discountBasisPoints: 800, minimumQuantity: 200 },
    { discountBasisPoints: 1_200, minimumQuantity: 500 },
    { discountBasisPoints: 1_500, minimumQuantity: 1_000 },
  ]);

  assert.deepEqual(choices.map((choice) => choice.quantity), [20, 100, 200, 500]);
  assert.deepEqual(choices.map((choice) => choice.discountBasisPoints), [null, 500, 800, 1_200]);
});

test("quantityChoices drops tiers at or below the minimum", () => {
  const choices = quantityChoices(100, [
    { discountBasisPoints: 300, minimumQuantity: 50 },
    { discountBasisPoints: 500, minimumQuantity: 100 },
    { discountBasisPoints: 800, minimumQuantity: 200 },
  ]);

  assert.deepEqual(choices.map((choice) => choice.quantity), [100, 200]);
});

test("isLightColor tells a light swatch from a dark one", () => {
  assert.equal(isLightColor("#ffffff"), true);
  assert.equal(isLightColor("#f5f5f0"), true);
  assert.equal(isLightColor("#fff"), true);
  assert.equal(isLightColor("#111111"), false);
  assert.equal(isLightColor("#1e3a8a"), false);
  assert.equal(isLightColor("zz"), false);
});

test("isLightColor counts a light grey that is hard to see on white", () => {
  assert.equal(isLightColor("#e0e0e0"), true);
  assert.equal(isLightColor("#9ca3af"), false);
});

test("boltNudge names the missing hats only within 10% of a full fabric", () => {
  assert.equal(boltNudge(150, 160), 10);
  assert.equal(boltNudge(100, 160), null);
  assert.equal(boltNudge(160, 160), null);
  assert.equal(boltNudge(0, 160), null);
  assert.equal(boltNudge(9, 10), 1);
});
