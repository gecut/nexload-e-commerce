import assert from "node:assert/strict";
import test from "node:test";

import type { Product, ProductVariant } from "@/generated/payload-types";

import { toSearchIndexText } from "@nexload-sdk/persian/text";

import { toProductSearchDocument as toDocument } from "./product-document.mapper";

const product = {
  createdAt: "2026-01-02T03:04:05.000Z",
  id: 7,
  salesScore: 12,
  title: "كلاه نقاب‌دار ۲",
} as Product;

function variant(overrides: Partial<ProductVariant>): ProductVariant {
  return {
    active: true,
    id: 1,
    price: 100,
    sku: "SKU-1",
    title: "قرمز",
    ...overrides,
  } as ProductVariant;
}

const NOW = new Date("2026-12-27T12:00:00.000Z");

/** The document at `NOW` of a product without a brand, unless the input says otherwise. */
function toProductSearchDocument(input: Omit<Parameters<typeof toDocument>[0], "brand" | "now"> & Partial<Parameters<typeof toDocument>[0]>) {
  return toDocument({ brand: null, now: NOW, ...input });
}

const categories = [
  { parentSlug: "clothes", slug: "hats", title: "کلاه" },
  { parentSlug: "clothes", slug: "caps", title: "کپ" },
  { parentSlug: null, slug: "clothes", title: "پوشاک" },
];
const tags = [{ slug: "new", title: "جدید" }];

test("searchText joins title, variants, skus, categories and tags", () => {
  const variants = [variant({}), variant({ id: 2, sku: "SKU-2", title: "آبی" })];
  const document = toProductSearchDocument({ categories, product, tags, variants });
  assert.equal(
    document.searchText,
    toSearchIndexText(
      product.title,
      "قرمز",
      "آبی",
      "SKU-1",
      "SKU-2",
      "کلاه",
      "کپ",
      "پوشاک",
      "جدید",
    ),
  );
});

test("every normalized query word is a word of searchText", () => {
  const document = toProductSearchDocument({
    categories: [],
    product,
    tags: [],
    variants: [],
  });
  // The index text keeps both "نقاب دار" and "نقابدار", so the whole query is not contiguous.
  const indexed = new Set(document.searchText.split(" "));

  for (const word of toSearchIndexText("کلاه نقابدار 2").split(" ")) {
    assert.ok(indexed.has(word), word);
  }
});

test("prices hold only active variants and minPrice is their minimum", () => {
  const document = toProductSearchDocument({
    categories: [],
    product,
    tags: [],
    variants: [
      variant({ price: 500 }),
      variant({ id: 2, price: 100 }),
      variant({ active: false, id: 3, price: 1 }),
      variant({ active: null, id: 4, price: 2 }),
    ],
  });
  assert.deepEqual(document.prices, [500, 100]);
  assert.equal(document.minPrice, 100);
});

test("minPrice is null without an active variant", () => {
  const document = toProductSearchDocument({
    categories: [],
    product,
    tags: [],
    variants: [variant({ active: false })],
  });
  assert.deepEqual(document.prices, []);
  assert.equal(document.minPrice, null);
});

test("categorySlugs adds each parent once", () => {
  const document = toProductSearchDocument({ categories, product, tags, variants: [] });
  assert.deepEqual(document.categorySlugs, ["hats", "clothes", "caps"]);
  assert.deepEqual(document.tagSlugs, ["new"]);
});

test("id, skus and createdAt come from the records", () => {
  const document = toProductSearchDocument({
    categories: [],
    product,
    tags: [],
    variants: [variant({}), variant({ id: 2, sku: "SKU-2" })],
  });
  assert.equal(document.id, 7);
  assert.deepEqual(document.skus, ["SKU-1", "SKU-2"]);
  assert.equal(document.createdAt, Date.parse(product.createdAt));
  assert.equal(document.title, product.title);
});

test("a running sale makes the price, and only a variant with stock puts the product on sale", () => {
  const sale = { saleFrom: NOW.toISOString(), salePrice: 60, saleUntil: "2026-12-27T13:00:00.000Z" };
  const document = (now: Date, stockQuantity: number) => {
    const { inStock, minPrice, onSale } = toProductSearchDocument({
      categories: [],
      now,
      product,
      tags: [],
      variants: [variant({ ...sale, stockQuantity }), variant({ id: 2, price: 90, stockQuantity: 0 })],
    });

    return { inStock, minPrice, onSale };
  };

  assert.deepEqual(document(NOW, 1), { inStock: true, minPrice: 60, onSale: true });
  assert.deepEqual(document(NOW, 0), { inStock: false, minPrice: 60, onSale: false });
  assert.deepEqual(document(new Date(sale.saleUntil), 1), { inStock: true, minPrice: 90, onSale: false });
});

test("the brand can be filtered and searched, and the sales order the best sellers", () => {
  const document = toProductSearchDocument({
    brand: { slug: "nex", title: "نکسلود" },
    categories: [],
    product,
    tags: [],
    variants: [],
  });

  assert.equal(document.brandSlug, "nex");
  assert.ok(document.searchText.split(" ").includes(toSearchIndexText("نکسلود")));
  assert.equal(document.salesScore, 12);
  assert.equal(toProductSearchDocument({ categories: [], product, tags: [], variants: [] }).brandSlug, null);
});
