import { quoteVariantPricing, toVariantSale } from "@repo/schema/catalog/product-pricing";

import type { Product, ProductVariant } from "@/generated/payload-types";

import { toSearchIndexText } from "@nexload-sdk/persian/text";

export type ProductSearchDocument = {
  id: number;
  title: string;
  searchText: string;
  skus: string[];
  categorySlugs: string[];
  tagSlugs: string[];
  brandSlug: string | null;
  /** What one piece of each active variant costs when the document is written; a job writes it again when a sale starts or ends. */
  prices: number[];
  minPrice: number | null;
  /** At least one active variant has stock. */
  inStock: boolean;
  /** At least one active variant has stock and a sale that makes its price. */
  onSale: boolean;
  /** Units sold in the last 30 days. */
  salesScore: number;
  /** Epoch milliseconds. */
  createdAt: number;
};

type ProductSearchDocumentInput = {
  product: Product;
  variants: ProductVariant[];
  categories: Array<{ slug: string; title: string; parentSlug: string | null }>;
  tags: Array<{ slug: string; title: string }>;
  brand: { slug: string; title: string } | null;
  /** The time that decides the prices. */
  now: Date;
};

export function toProductSearchDocument({
  brand,
  categories,
  now,
  product,
  tags,
  variants,
}: ProductSearchDocumentInput): ProductSearchDocument {
  const skus = variants.map((variant) => variant.sku);
  const activeVariants = variants.filter((variant) => variant.active === true);
  const { lineQuotes } = quoteVariantPricing(
    activeVariants.map((variant) => ({
      baseUnitPrice: variant.price,
      pricingTiers: variant.pricingTiers ?? [],
      quantity: 1,
      sale: toVariantSale(variant),
      variantId: variant.id,
    })),
    now,
  );
  const prices = lineQuotes.map((line) => line.effectiveUnitPrice);
  const stocked = activeVariants.map((variant) => (variant.stockQuantity ?? 0) > 0);
  // A parent category lists its children's products, so the parent slug is indexed too.
  const categorySlugs = [
    ...new Set(
      categories.flatMap(({ parentSlug, slug }) =>
        parentSlug === null ? [slug] : [slug, parentSlug],
      ),
    ),
  ];

  return {
    brandSlug: brand?.slug ?? null,
    categorySlugs,
    createdAt: Date.parse(product.createdAt),
    id: product.id,
    inStock: stocked.includes(true),
    minPrice: prices.length > 0 ? Math.min(...prices) : null,
    onSale: lineQuotes.some((line, index) => line.pricingSource === "sale" && stocked[index] === true),
    prices,
    salesScore: product.salesScore,
    searchText: toSearchIndexText(
      product.title,
      ...variants.map((variant) => variant.title),
      ...skus,
      ...categories.map((category) => category.title),
      ...tags.map((tag) => tag.title),
      brand?.title,
    ),
    skus,
    tagSlugs: tags.map((tag) => tag.slug),
    title: product.title,
  };
}
