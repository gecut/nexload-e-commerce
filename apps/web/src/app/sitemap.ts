import type { MetadataRoute } from "next";

import { getArticles } from "@/modules/content/server";
import { getCatalog, getCatalogFacets } from "@/modules/shop/server";
import { webEnv } from "@/shared/lib/env.server";

const publicRoutes = [
  "/",
  "/shop",
  "/blogs",
  "/portfolio",
  "/about-us",
  "/contact",
  "/cooperation",
] as const;

type SitemapPage<T> = {
  items: T[]
  totalPages: number
};

async function collectPages<T>(loadPage: (page: number) => Promise<SitemapPage<T>>): Promise<T[]> {
  const first = await loadPage(1);
  const items = [...first.items];
  const batchSize = 10;

  for (let start = 2; start <= first.totalPages; start += batchSize) {
    const pages = await Promise.all(
      Array.from(
        { length: Math.min(batchSize, first.totalPages - start + 1) },
        (_, index) => loadPage(start + index),
      ),
    );
    items.push(...pages.flatMap((page) => page.items));
  }

  return items;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = publicRoutes.map((path) => ({
    url: new URL(path, webEnv.siteUrl).toString(),
  }));

  try {
    const [products, articles, facets] = await Promise.all([
      collectPages((page) => getCatalog({ page, pageSize: 100 })),
      collectPages((page) => getArticles(page, 100)),
      getCatalogFacets(),
    ]);
    entries.push(
      ...products.map((product) => ({
        url: new URL(`/shop/${product.slug}`, webEnv.siteUrl).toString(),
      })),
      ...articles.map((article) => ({
        url: new URL(`/blogs/${article.slug}`, webEnv.siteUrl).toString(),
      })),
      ...facets.categories.map((category) => ({
        url: new URL(`/shop/c/${category.slug}`, webEnv.siteUrl).toString(),
      })),
    );
  } catch {
    // Static routes remain available when CMS is temporarily unavailable.
  }

  return entries;
}
