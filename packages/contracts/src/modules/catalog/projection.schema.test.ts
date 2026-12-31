import assert from "node:assert/strict";
import test from "node:test";

import * as z from "zod";

import { productCardSchema, storefrontFacetsSchema } from "./projection.schema";

test("storefront facets reject a negative count", () => {
  assert.equal(storefrontFacetsSchema.safeParse({ categories: { caps: -1 }, tags: {} }).success, false);
});

test("storefront facets reject a non-integer count", () => {
  assert.equal(storefrontFacetsSchema.safeParse({ categories: {}, tags: { new: 1.5 } }).success, false);
});

const prices = {
  basePrice: 400_000,
  discountPercent: 25,
  maximumPrice: 500_000,
  minimumPrice: 300_000,
  minimumTierPrice: null,
  quantityPrices: [{ minimumQuantity: 10, unitPrice: 280_000 }],
};
const card = {
  brand: { slug: "brand", title: "برند" },
  createdAt: "2026-12-27T08:00:00.000Z",
  hasTierPricing: true,
  hoverImage: null,
  id: 5,
  image: null,
  inStock: true,
  priceChange: { ...prices, at: "2026-12-27T09:00:00.000Z", basePrice: null, discountPercent: null, minimumPrice: 400_000 },
  prices,
  rating: null,
  slug: "cap",
  title: "کلاه",
};

test("a card encodes the prices of now and of the next sale boundary unchanged", async () => {
  assert.deepEqual(await z.encodeAsync(productCardSchema, card), card);
  assert.equal(productCardSchema.safeParse({ ...card, brand: null, priceChange: null }).success, true);
});

test("a discount is a whole percent from 1 to 100, or none", () => {
  const accepts = (discountPercent: number | null) => (
    productCardSchema.safeParse({ ...card, prices: { ...prices, discountPercent } }).success
  );

  assert.deepEqual([null, 1, 100].map(accepts), [true, true, true]);
  assert.deepEqual([0, 12.5, 101].map(accepts), [false, false, false]);
});
