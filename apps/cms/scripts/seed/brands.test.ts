import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import test from "node:test";

import { seedBrands } from "./brands";
import { loadSourceData, seedAssetPath } from "./source-data";

test("every brand has a logo file and names products that the seed creates, each one once", async () => {
  const { products } = await loadSourceData();
  const known = new Set(products.map(({ slug }) => slug));
  const branded = seedBrands.flatMap((brand) => brand.products);

  assert.deepEqual(branded.filter((slug) => !known.has(slug)), []);
  assert.equal(new Set(branded).size, branded.length);
  assert.ok(branded.length < known.size, "some products have no brand");
  await Promise.all(seedBrands.map(({ slug }) => access(seedAssetPath(`/images/brands/${slug}.png`))));
});
