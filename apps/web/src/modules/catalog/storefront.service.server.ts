import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { safeDecodeSlug } from "@/shared/lib";
import { cms } from "@/shared/lib/server";

export type CatalogQuery = {
  brands?: string[]
  category?: string
  inStock?: boolean
  maximumPrice?: number
  minimumPrice?: number
  onSale?: boolean
  page?: number
  pageSize?: number
  query?: string
  sort?: "best-selling" | "newest" | "price-asc" | "price-desc"
  tags?: string[]
};

export async function getCatalog(query: CatalogQuery = {}) {
  "use cache";

  cacheTag(CACHE_TAGS.catalog, CACHE_TAGS.products);

  const result = await cms.operations.catalog.listStorefrontProducts({
    brands: query.brands ?? [],
    inStock: query.inStock ?? false,
    onSale: query.onSale ?? false,
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 24,
    sort: query.sort ?? "newest",
    tags: query.tags ?? [],
    ...(query.category ? { category: query.category } : {}),
    ...(query.maximumPrice === undefined ? {} : { maximumPrice: query.maximumPrice }),
    ...(query.minimumPrice === undefined ? {} : { minimumPrice: query.minimumPrice }),
    ...(query.query ? { query: query.query } : {}),
  });

  // A text search without facets came from the Postgres fallback: a short life lets one Meilisearch blip pass.
  if (query.query && result.facets === null) cacheLife("volatile");
  else cacheLife("catalog");

  return result;
}

export async function getProduct(slug: string) {
  "use cache";

  cacheLife("catalog");
  const cleanSlug = safeDecodeSlug(slug);
  cacheTag(CACHE_TAGS.catalog, CACHE_TAGS.products, CACHE_TAGS.product(cleanSlug));

  const product = await cms.operations.catalog.getProductPage({ slug: cleanSlug });

  cacheTag(CACHE_TAGS.productById(product.id));

  return product;
}

export async function getCatalogFacets() {
  "use cache";

  cacheLife("catalog");
  cacheTag(CACHE_TAGS.catalog, CACHE_TAGS.brands, CACHE_TAGS.categories);

  return cms.operations.catalog.listStorefrontFacets({});
}
