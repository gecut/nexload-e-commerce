import assert from "node:assert/strict";
import test from "node:test";

import { toProductCard } from "./product-card.mapper";

const product = { createdAt: "2026-12-01T10:00:00.000Z", id: 1, ratingSum: 0, reviewCount: 0, slug: "cap", title: "کلاه" };

const NOW = new Date("2026-12-27T12:00:00.000Z");
const at = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000).toISOString();

type Tier = { discountBasisPoints: number; minimumQuantity: number };

function variant(id: number, price: number, pricingTiers: Tier[], fields: Record<string, unknown> = {}) {
  return { active: true, id, price, pricingTiers, stockQuantity: 1, ...fields };
}

/** The sale fields of a window given in minutes from `NOW`. */
const sale = (salePrice: number, from: number, until: number) => ({ saleFrom: at(from), salePrice, saleUntil: at(until) });

function media(id: number, sortOrder: number, isPrimary: boolean) {
  return { id, isPrimary, media: { alt: `m${id}`, filename: `m${id}.webp`, height: 10, id, width: 10 }, sortOrder };
}

function card(variants: unknown[], links: unknown[] = [], brand: { slug: string; title: string } | null = null) {
  return toProductCard({
    brand,
    media: links as never,
    now: NOW,
    product: product as never,
    requestURL: "http://localhost",
    variants: variants as never,
  });
}

test("quantity prices give the lowest unit price at every threshold any variant defines", () => {
  const result = card([
    variant(1, 100_000, [{ discountBasisPoints: 1000, minimumQuantity: 6 }, { discountBasisPoints: 2000, minimumQuantity: 12 }]),
    variant(2, 95_000, []),
  ]);

  assert.deepEqual(result.prices.quantityPrices, [
    { minimumQuantity: 6, unitPrice: 90_000 },
    { minimumQuantity: 12, unitPrice: 80_000 },
  ]);
});

test("a product without tiers has no quantity prices", () => {
  assert.deepEqual(card([variant(1, 50_000, [])]).prices.quantityPrices, []);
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

test("without a sale the prices are the normal ones and nothing is struck through", () => {
  const { priceChange, prices } = card([variant(1, 100_000, []), variant(2, 60_000, [])]);

  assert.deepEqual(prices, {
    basePrice: null,
    discountPercent: null,
    maximumPrice: 100_000,
    minimumPrice: 60_000,
    minimumTierPrice: null,
    quantityPrices: [],
  });
  assert.equal(priceChange, null);
});

test("an active sale gives the price, the struck price of that variant and the largest percent", () => {
  const { prices } = card([
    variant(1, 100_000, [{ discountBasisPoints: 1000, minimumQuantity: 6 }], sale(70_000, -10, 600)),
    variant(2, 200_000, [], sale(100_000, -10, 600)),
    variant(3, 90_000, []),
  ]);

  assert.deepEqual(prices, {
    basePrice: 100_000,
    discountPercent: 50,
    maximumPrice: 100_000,
    minimumPrice: 70_000,
    minimumTierPrice: 90_000,
    quantityPrices: [{ minimumQuantity: 6, unitPrice: 70_000 }],
  });
});

test("no price is struck through when the cheapest variant has no sale", () => {
  const { prices } = card([variant(1, 100_000, [], sale(80_000, -10, 600)), variant(2, 50_000, [])]);

  assert.deepEqual([prices.minimumPrice, prices.basePrice, prices.discountPercent], [50_000, null, 20]);
});

test("a sale that starts within one hour is announced with the prices from its start", () => {
  const { priceChange, prices } = card([variant(1, 100_000, [], sale(80_000, 60, 600))]);

  assert.equal(prices.minimumPrice, 100_000);
  assert.deepEqual(priceChange, {
    at: at(60),
    basePrice: 100_000,
    discountPercent: 20,
    maximumPrice: 80_000,
    minimumPrice: 80_000,
    minimumTierPrice: null,
    quantityPrices: [],
  });
});

test("a sale that starts later than one hour stays secret", () => {
  const result = card([variant(1, 100_000, [], sale(80_000, 61, 600))]);

  assert.equal(result.priceChange, null);
  assert.doesNotMatch(JSON.stringify(result), /80000/u);
});

test("the nearest boundary of all variants is the next change, and the end of a sale brings the normal price back", () => {
  const { priceChange } = card([
    variant(1, 100_000, [], sale(80_000, -10, 20)),
    variant(2, 200_000, [], sale(150_000, 40, 600)),
  ]);

  assert.deepEqual([priceChange?.at, priceChange?.minimumPrice, priceChange?.basePrice], [at(20), 100_000, null]);
});

test("a product is in stock with one active variant that has stock, and names its brand", () => {
  const brand = { slug: "nex", title: "نکس" };

  assert.equal(card([variant(1, 1, [], { stockQuantity: 0 }), variant(2, 1, [])]).inStock, true);
  assert.equal(card([variant(1, 1, [], { stockQuantity: 0 })]).inStock, false);
  assert.equal(card([variant(1, 1, [], { active: false })]).inStock, false);
  assert.deepEqual(card([variant(1, 1, [])], [], brand).brand, brand);
  assert.equal(card([variant(1, 1, [])]).brand, null);
});
