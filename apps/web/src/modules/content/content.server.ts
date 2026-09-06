import { cacheLife, cacheTag } from "next/cache";
import "server-only";

import {
  defaultStoreName,
  fallbackNavigation,
} from "@/shared/config/site";
import { cms } from "@/shared/lib/cms.server";

export async function getLandingData() {
  "use cache";
  cacheLife({ expire: 3_600, revalidate: 300, stale: 60 });
  cacheTag("content", "catalog", "products", "categories");

  try {
    return await cms.operations.content.getLanding({});
  } catch {
    return {
      categories: [],
      faqs: [],
      featuredProducts: [],
      latestArticles: [],
      navigation: [...fallbackNavigation],
      storeName: defaultStoreName,
      supportEmail: null,
      supportPhone: null,
    };
  }
}

export async function getContentPage(slug: string) {
  "use cache";
  cacheLife({ expire: 3_600, revalidate: 300, stale: 60 });
  cacheTag("content", `page:${slug}`);
  try {
    return await cms.operations.content.getPage({ slug });
  } catch {
    return null;
  }
}

export async function getArticle(slug: string) {
  "use cache";
  cacheLife({ expire: 3_600, revalidate: 300, stale: 60 });
  cacheTag("content", `article:${slug}`);
  return cms.operations.content.getArticle({ slug });
}

export async function getArticles(page = 1, pageSize = 12, categorySlug?: string) {
  "use cache";
  cacheLife({ expire: 3_600, revalidate: 300, stale: 60 });
  cacheTag("content", "articles");
  return cms.operations.content.listArticles({
    page,
    pageSize,
    ...(categorySlug ? { categorySlug, } : {}),
  });
}
