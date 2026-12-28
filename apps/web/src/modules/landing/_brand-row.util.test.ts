import assert from "node:assert/strict";
import test from "node:test";

import { brandRow } from "./_brand-row.util";

test("after one round leaves the screen, the others still cover the widest one", () => {
  for (const brandCount of [3, 4, 8, 15, 40]) {
    const { repeat } = brandRow(brandCount);

    assert.ok((repeat - 1) * brandCount * 196 >= 2880, `${brandCount} brands`);
  }
});

test("a long list repeats less and turns at the same speed", () => {
  assert.equal(brandRow(40).repeat, 2);
  assert.equal(brandRow(40).durationSeconds / 40, brandRow(3).durationSeconds / 3);
});
