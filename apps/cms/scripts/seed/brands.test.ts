import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import test from "node:test";

import { seedBrands } from "./brands";
import { loadSourceData, seedAssetPath } from "./source-data";

test("every brand has a logo file and a product, and some products have no brand", async () => {
  const { products } = await loadSourceData();
  const named = new Set(products.map(({ brand }) => brand));

  assert.ok(named.delete(null), "every product has a brand");
  assert.deepEqual([...named].toSorted(), seedBrands.map(({ slug }) => slug).toSorted());
  await Promise.all(seedBrands.map(({ slug }) => access(seedAssetPath(`/images/brands/${slug}.png`))));
});
