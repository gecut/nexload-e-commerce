import type { MetadataRoute } from "next";

import { getArticles } from "@/modules/content/server";
import { getCatalog, getCatalogFacets } from "@/modules/shop/server";
import { getSeoSite, seoLogger } from "@/shared/lib/seo.server";
import { toSeoDocument } from "@nexload-sdk/seo";
import { createSitemap } from "@nexload-sdk/seo/next";

const publicRoutes = [
  "/",
  "/shop",
  "/blogs",
  "/portfolio",
  "/about-us",
  "/contact",
  "/cooperation",
] as const;

type SitemapItem = { id: number | string; slug: string; title: string };

function sitemapDocs(items: ReadonlyArray<SitemapItem>, prefix: string) {
  return items.map((item) => toSeoDocument(
    { id: item.id, title: item.title },
    { path: `${prefix}/${item.slug}` },
  ));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const collect = createSitemap({
    logger: seoLogger,
    site: await getSeoSite(),
    // Insertion order is the output order: static routes, products, articles, categories.
    sources: {
      static: async () => ({
        docs: publicRoutes.map((path) => toSeoDocument({ id: path }, { path })),
        hasNextPage: false,
      }),
      products: async (page) => {
        const result = await getCatalog({ page, pageSize: 100 });

        return { docs: sitemapDocs(result.items, "/shop"), hasNextPage: page < result.totalPages };
      },
      articles: async (page) => {
        const result = await getArticles(page, 100);

        return { docs: sitemapDocs(result.items, "/blogs"), hasNextPage: page < result.totalPages };
      },
      categories: async () => {
        const facets = await getCatalogFacets();

        return { docs: sitemapDocs(facets.categories, "/shop/c"), hasNextPage: false };
      },
    },
  });

  return collect();
}
