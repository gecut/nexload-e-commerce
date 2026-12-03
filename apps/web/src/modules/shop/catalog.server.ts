import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { cms } from "@/shared/lib/cms.server";

export type CatalogQuery = {
  category?: string
  maximumPrice?: number
  minimumPrice?: number
  page?: number
  pageSize?: number
  query?: string
  sort?: "newest" | "price-asc" | "price-desc"
  tags?: string[]
};

export async function getCatalog(query: CatalogQuery = {}) {
  "use cache";

  cacheLife("catalog");
  cacheTag(CACHE_TAGS.catalog, CACHE_TAGS.products);

  return cms.operations.catalog.listStorefrontProducts({
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 24,
    sort: query.sort ?? "newest",
    tags: query.tags ?? [],
    ...(query.category ? { category: query.category } : {}),
    ...(query.maximumPrice === undefined ? {} : { maximumPrice: query.maximumPrice }),
    ...(query.minimumPrice === undefined ? {} : { minimumPrice: query.minimumPrice }),
    ...(query.query ? { query: query.query } : {}),
  });
}

function safeDecodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug).trim();
  } catch {
    return slug.trim();
  }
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
  cacheTag(CACHE_TAGS.catalog, CACHE_TAGS.categories);

  return cms.operations.catalog.listStorefrontFacets({});
}
