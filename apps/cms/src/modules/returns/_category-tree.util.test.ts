import assert from "node:assert/strict";
import test from "node:test";

import { withDescendants } from "./_category-tree.util";

const categories = [
  { id: 1, parent: null, },
  { id: 2, parent: 1, },
  { id: 3, parent: { id: 2, }, },
  { id: 4, parent: null, },
  { id: 5, },
];

test("a category brings all levels below it, and nothing beside or above it", () => {
  assert.deepEqual([...withDescendants([1], categories)].sort(), [1, 2, 3]);
  assert.deepEqual([...withDescendants([2, 4], categories)].sort(), [2, 3, 4]);
  assert.deepEqual([...withDescendants([3], categories)], [3]);
});

test("a circle of parents, which the panel refuses, does not hang the read", () => {
  assert.deepEqual([...withDescendants([6], [{ id: 6, parent: 7, }, { id: 7, parent: 6, }])].sort(), [6, 7]);
});
