import assert from "node:assert/strict";
import test from "node:test";

import { rialToToman, tomanToRial } from "./_rial.util";

test("converts toman to rial", () => {
  assert.equal(tomanToRial(0), 0);
  assert.equal(tomanToRial(125_000), 1_250_000);
});

test("converts rial to toman", () => {
  assert.equal(rialToToman(0), 0);
  assert.equal(rialToToman(1_250_000), 125_000);
});

test("rejects rial amounts that are not divisible by 10", () => {
  assert.throws(() => rialToToman(1_250_005), /not divisible by 10 Rials/);
});

test("rejects values outside the safe integer range or negative", () => {
  assert.throws(() => tomanToRial(Number.MAX_SAFE_INTEGER));
  assert.throws(() => tomanToRial(-1));
  assert.throws(() => tomanToRial(1.5));
  assert.throws(() => rialToToman(-10));
  assert.throws(() => rialToToman(10.5));
});
