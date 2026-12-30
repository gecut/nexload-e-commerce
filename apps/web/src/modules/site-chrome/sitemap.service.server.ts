import type { MetadataRoute } from "next";

import { connection } from "next/server";

import { getCatalog, getCatalogFacets } from "@/modules/catalog/server";
import { getArticles } from "@/modules/content/server";
import { getSeoSite, seoLogger } from "@/shared/lib/server";
import { toSeoDocument } from "@nexload-sdk/seo";
import { createSitemap } from "@nexload-sdk/seo/next";

const publicRoutes = [
  "/",
  "/shop",
  "/blogs",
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

/**
 * `createSitemap` leaves out a source that fails. A list without its products would tell a search engine that they are gone,
 * so a CMS that does not answer is an error of the whole file here, and the search engine keeps the last one.
 */
export async function generateSitemap(): Promise<MetadataRoute.Sitemap> {
  // `next build` reaches no CMS.
  await connection();
  await Promise.all([getCatalog({ page: 1, pageSize: 100 }), getArticles({ page: 1, pageSize: 100 }), getCatalogFacets()]);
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
        const result = await getArticles({ page, pageSize: 100 });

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
