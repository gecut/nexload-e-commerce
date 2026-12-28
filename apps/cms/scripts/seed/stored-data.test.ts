import assert from "node:assert/strict";
import test from "node:test";

import { holdsData } from "./stored-data";

test("a stored row holds the seed data when every seeded value is already there", () => {
  const stored = { id: 7, price: 90_000, slug: "cap", tiers: [{ id: "a1", minimumQuantity: 6, }], updatedAt: "2026-12-01T00:00:00.000Z", };

  assert.equal(holdsData(stored, { price: 90_000, tiers: [{ minimumQuantity: 6, }], }), true);
  assert.equal(holdsData(stored, { price: 95_000, }), false);
});

test("a list that got longer, shorter or another order is another list", () => {
  assert.equal(holdsData({ ids: [1, 2], }, { ids: [1], }), false);
  assert.equal(holdsData({ ids: [1, 2], }, { ids: [2, 1], }), false);
  assert.equal(holdsData({ ids: [1, 2], }, { ids: [1, 2], }), true);
});

test("an empty value and a missing value are the same, and a filled one is not", () => {
  assert.equal(holdsData({ parent: null, }, { parent: undefined, }), true);
  assert.equal(holdsData({}, { parent: null, }), true);
  assert.equal(holdsData({ parent: 3, }, { parent: null, }), false);
});

test("a populated relation counts as its id", () => {
  assert.equal(holdsData({ media: { filename: "a.webp", id: 4, }, }, { media: 4, }), true);
  assert.equal(holdsData({ media: { filename: "a.webp", id: 5, }, }, { media: 4, }), false);
});
