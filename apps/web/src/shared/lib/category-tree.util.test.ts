import assert from "node:assert/strict";
import test from "node:test";

import { categoryTree } from "./category-tree.util";

const item = (id: number, parentId: null | number) => ({ id, parentId, title: String(id) });

test("groups children under their parent in list order", () => {
  const tree = categoryTree([item(1, null), item(3, 1), item(2, null), item(4, 1), item(5, 2)]);

  assert.deepEqual(tree.map((root) => [root.id, root.children.map((child) => child.id)]), [
    [1, [3, 4]],
    [2, [5]],
  ]);
});

test("a category whose parent is not in the list stands as a root", () => {
  const tree = categoryTree([item(7, 99), item(1, null)]);

  assert.deepEqual(tree.map((root) => root.id), [7, 1]);
});
