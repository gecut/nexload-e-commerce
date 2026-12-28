import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { seedCategoryKeys, seedCategoryTree } from "./category-tree";

describe("seedCategoryTree", () => {
  test("names every parent before its children, and every slug once", () => {
    const seen = new Set<string>();

    for (const { key, parentKey } of seedCategoryTree) {
      assert.ok(parentKey === null || seen.has(parentKey), `${key} comes before its parent`);
      seen.add(key);
    }
    assert.equal(new Set(seedCategoryTree.map(({ slug }) => slug)).size, seedCategoryTree.length);
  });
});

describe("seedCategoryKeys", () => {
  test("keeps the order of the source", () => {
    assert.deepEqual(seedCategoryKeys({ categories: ["home", "home-kitchen"], slug: "mug", }), ["home", "home-kitchen"]);
  });

  test("refuses a category that the tree does not have", () => {
    assert.throws(() => seedCategoryKeys({ categories: ["garden"], slug: "mug", }), /mug.*garden/u);
  });
});
