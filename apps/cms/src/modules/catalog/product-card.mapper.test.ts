import assert from "node:assert/strict";
import test from "node:test";

import { toProductCard } from "./product-card.mapper";

const product = { createdAt: "2026-12-01T10:00:00.000Z", id: 1, ratingSum: 0, reviewCount: 0, slug: "cap", title: "کلاه" };

function variant(id: number, price: number, pricingTiers: { discountBasisPoints: number; minimumQuantity: number }[]) {
  return { active: true, id, price, pricingTiers };
}

function media(id: number, sortOrder: number, isPrimary: boolean) {
  return { id, isPrimary, media: { alt: `m${id}`, filename: `m${id}.webp`, height: 10, id, width: 10 }, sortOrder };
}

function card(variants: unknown[], links: unknown[] = []) {
  return toProductCard(product as never, variants as never, links as never, "http://localhost");
}

test("quantity prices give the lowest unit price at every threshold any variant defines", () => {
  const result = card([
    variant(1, 100_000, [{ discountBasisPoints: 1000, minimumQuantity: 6 }, { discountBasisPoints: 2000, minimumQuantity: 12 }]),
    variant(2, 95_000, []),
  ]);

  assert.deepEqual(result.quantityPrices, [
    { minimumQuantity: 6, unitPrice: 90_000 },
    { minimumQuantity: 12, unitPrice: 80_000 },
  ]);
});

test("a product without tiers has no quantity prices", () => {
  assert.deepEqual(card([variant(1, 50_000, [])]).quantityPrices, []);
});

test("the hover image is the first non-primary media in sort order", () => {
  const result = card([variant(1, 1, [])], [media(3, 2, false), media(1, 0, true), media(2, 1, false)]);

  assert.equal(result.image?.id, 1);
  assert.equal(result.hoverImage?.id, 2);
});

test("no hover image without a primary image to swap from", () => {
  const result = card([variant(1, 1, [])], [media(2, 1, false)]);

  assert.equal(result.image, null);
  assert.equal(result.hoverImage, null);
});
