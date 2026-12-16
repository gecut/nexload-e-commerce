import type { Product, ProductVariant } from "@/generated/payload-types";

import { toSearchIndexText } from "@nexload-sdk/persian/text";

export type ProductSearchDocument = {
  id: number;
  title: string;
  searchText: string;
  skus: string[];
  categorySlugs: string[];
  tagSlugs: string[];
  prices: number[];
  minPrice: number | null;
  /** Epoch milliseconds. */
  createdAt: number;
};

type ProductSearchDocumentInput = {
  product: Product;
  variants: ProductVariant[];
  categories: Array<{ slug: string; title: string; parentSlug: string | null }>;
  tags: Array<{ slug: string; title: string }>;
};

export function toProductSearchDocument({
  categories,
  product,
  tags,
  variants,
}: ProductSearchDocumentInput): ProductSearchDocument {
  const skus = variants.map((variant) => variant.sku);
  const prices = variants
    .filter((variant) => variant.active === true)
    .map((variant) => variant.price);
  // A parent category lists its children's products, so the parent slug is indexed too.
  const categorySlugs = [
    ...new Set(
      categories.flatMap(({ parentSlug, slug }) =>
        parentSlug === null ? [slug] : [slug, parentSlug],
      ),
    ),
  ];

  return {
    categorySlugs,
    createdAt: Date.parse(product.createdAt),
    id: product.id,
    minPrice: prices.length > 0 ? Math.min(...prices) : null,
    prices,
    searchText: toSearchIndexText(
      product.title,
      ...variants.map((variant) => variant.title),
      ...skus,
      ...categories.map((category) => category.title),
      ...tags.map((tag) => tag.title),
    ),
    skus,
    tagSlugs: tags.map((tag) => tag.slug),
    title: product.title,
  };
}
