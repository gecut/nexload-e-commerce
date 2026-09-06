import { cacheLife, cacheTag } from "next/cache";
import "server-only";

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
  cacheLife({ expire: 3_600, revalidate: 300, stale: 60 });
  cacheTag("catalog", "products");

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

export async function getProduct(slug: string) {
  "use cache";
  cacheLife({ expire: 3_600, revalidate: 300, stale: 60 });
  cacheTag("catalog", "products", `product:${slug}`);
  return cms.operations.catalog.getProductPage({ slug });
}

export async function getCatalogFacets() {
  "use cache";
  cacheLife({ expire: 3_600, revalidate: 300, stale: 60 });
  cacheTag("catalog", "categories");
  return cms.operations.catalog.listStorefrontFacets({});
}
