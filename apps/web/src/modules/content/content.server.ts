import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import {
  defaultStoreName,
  fallbackNavigation,
} from "@/shared/config/site";
import { cms } from "@/shared/lib/cms.server";

export async function getLandingData() {
  "use cache";

  cacheLife("catalog");
  cacheTag(CACHE_TAGS.content, CACHE_TAGS.catalog, CACHE_TAGS.products, CACHE_TAGS.categories);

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

function safeDecodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug).trim();
  } catch {
    return slug.trim();
  }
}

export async function getContentPage(slug: string) {
  "use cache";

  cacheLife("content");
  const cleanSlug = safeDecodeSlug(slug);
  cacheTag(CACHE_TAGS.content, CACHE_TAGS.page(cleanSlug));
  try {
    return await cms.operations.content.getPage({ slug: cleanSlug });
  } catch {
    return null;
  }
}

export async function getArticle(slug: string) {
  "use cache";

  cacheLife("content");
  const cleanSlug = safeDecodeSlug(slug);
  cacheTag(CACHE_TAGS.content, CACHE_TAGS.article(cleanSlug));

  return cms.operations.content.getArticle({ slug: cleanSlug });
}

export async function getArticles(page = 1, pageSize = 12, categorySlug?: string) {
  "use cache";

  cacheLife("content");
  cacheTag(CACHE_TAGS.content, CACHE_TAGS.articles);
  const cleanCategorySlug = categorySlug ? safeDecodeSlug(categorySlug) : undefined;

  return cms.operations.content.listArticles({
    page,
    pageSize,
    ...(cleanCategorySlug ? { categorySlug: cleanCategorySlug } : {}),
  });
}
