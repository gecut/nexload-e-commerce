import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { seedCategoryKeys, seedCategoryTree } from "./category-tree";

describe("seedCategoryTree", () => {
  test("is two seasons, each with kids, women and men in that order", () => {
    assert.deepEqual(seedCategoryTree.map((node) => [node.title, node.parentKey, node.sortOrder]), [
      ["کلاه‌های تابستانی", null, 0],
      ["کلاه بچگانه تابستانی", "summer", 0],
      ["کلاه زنانه تابستانی", "summer", 1],
      ["کلاه مردانه تابستانی", "summer", 2],
      ["کلاه زمستانی", null, 1],
      ["کلاه بچگانه زمستانی", "winter", 0],
      ["کلاه زنانه زمستانی", "winter", 1],
      ["کلاه مردانه زمستانی", "winter", 2],
    ]);
    assert.equal(new Set(seedCategoryTree.map((node) => node.slug)).size, seedCategoryTree.length);
  });
});

describe("seedCategoryKeys", () => {
  test("files a unisex summer cap under summer, women and men", () => {
    assert.deepEqual(
      seedCategoryKeys({ audience: ["عمومی", "بزرگسال", "یونی‌سکس"], seasons: ["بهار", "تابستان", "پاییز"], }),
      ["summer", "summer-women", "summer-men"],
    );
  });

  test("autumn alone does not make a product a winter hat", () => {
    assert.deepEqual(seedCategoryKeys({ audience: ["یونی‌سکس"], seasons: ["پاییز"], }), []);
  });

  test("a kids winter hat goes under winter kids only", () => {
    assert.deepEqual(seedCategoryKeys({ audience: ["کودک"], seasons: ["زمستان"], }), ["winter", "winter-kids"]);
  });

  test("a four-season accessory stays out of the tree", () => {
    assert.deepEqual(seedCategoryKeys({ audience: ["یونی‌سکس"], seasons: ["چهارفصل"], }), []);
  });
});
