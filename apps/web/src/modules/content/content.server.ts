import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { BRAND_NAME } from "@/shared/config/labels";
import { fallbackNavigation } from "@/shared/config/site";
import { cms } from "@/shared/lib/cms.server";
import { logWebError } from "@/shared/lib/logging";
import { safeDecodeSlug } from "@/shared/lib/route-slug";
import { isDefinedError } from "@nexload-sdk/payload-operations/errors";

import type { LegalPageKey, SiteChrome } from "./content-types";

import { fallbackSiteChrome } from "./_site-chrome-fallback";

export type { SiteChrome } from "./content-types";

export async function getLandingData() {
  "use cache";

  cacheLife("catalog");
  cacheTag(
    CACHE_TAGS.content,
    CACHE_TAGS.catalog,
    CACHE_TAGS.products,
    CACHE_TAGS.categories,
  );

  const startedAt = performance.now();

  try {
    return await cms.operations.content.getLanding({});
  } catch (error) {
    // The shortest profile wins, so a transient failure never keeps the empty landing for the catalog lifetime.
    cacheLife("volatile");
    logWebError(
      {
        component: "content",
        durationMs: Math.round(performance.now() - startedAt),
        event: "content.landing.failed",
      },
      error,
      "Landing data unavailable; using the empty landing",
    );

    return {
      categories: [],
      faqs: [],
      featuredProducts: [],
      latestArticles: [],
      navigation: [...fallbackNavigation],
      storeName: BRAND_NAME,
      supportEmail: null,
      supportPhone: null,
    };
  }
}

export async function getSiteChrome(): Promise<SiteChrome> {
  "use cache";

  cacheLife("content");
  cacheTag(
    CACHE_TAGS.categories,
    CACHE_TAGS.global("legal-pages"),
    CACHE_TAGS.navigation,
    CACHE_TAGS.storeSettings,
  );

  const startedAt = performance.now();

  try {
    return await cms.operations.content.getSiteChrome({});
  } catch (error) {
    // The shortest profile wins, so a transient failure never hides the legal links, badges or consent for the content lifetime.
    cacheLife("volatile");
    logWebError(
      {
        component: "content",
        durationMs: Math.round(performance.now() - startedAt),
        event: "content.site_chrome.failed",
      },
      error,
      "Site chrome unavailable; using the fallback",
    );

    return fallbackSiteChrome;
  }
}

// Only a missing page becomes `null`; any other failure propagates so the cache never stores it as a 404.
export async function getLegalPage(key: LegalPageKey) {
  "use cache";

  cacheLife("content");
  cacheTag(CACHE_TAGS.global("legal-pages"));

  try {
    return await cms.operations.content.getLegalPage({ key });
  } catch (error) {
    if (isDefinedError(error, "NOT_FOUND")) return null;
    throw error;
  }
}

// Only a missing page becomes `null`; any other failure propagates so the cache never stores it as a 404.
export async function getContentPage(slug: string) {
  "use cache";

  cacheLife("content");
  const cleanSlug = safeDecodeSlug(slug);
  cacheTag(CACHE_TAGS.content, CACHE_TAGS.page(cleanSlug));
  try {
    return await cms.operations.content.getPage({ slug: cleanSlug });
  } catch (error) {
    if (isDefinedError(error, "NOT_FOUND")) return null;
    throw error;
  }
}

export async function getArticle(slug: string) {
  "use cache";

  cacheLife("content");
  const cleanSlug = safeDecodeSlug(slug);
  cacheTag(CACHE_TAGS.content, CACHE_TAGS.article(cleanSlug));

  return cms.operations.content.getArticle({ slug: cleanSlug });
}

export async function getArticles(
  page = 1,
  pageSize = 12,
  categorySlug?: string,
  query?: string,
) {
  "use cache";

  cacheLife("content");
  cacheTag(CACHE_TAGS.content, CACHE_TAGS.articles);
  const cleanCategorySlug = categorySlug
    ? safeDecodeSlug(categorySlug)
    : undefined;
  const cleanQuery = query?.trim();

  return cms.operations.content.listArticles({
    page,
    pageSize,
    ...(cleanCategorySlug ? { categorySlug: cleanCategorySlug } : {}),
    ...(cleanQuery ? { query: cleanQuery } : {}),
  });
}

export async function getArticleCategories() {
  "use cache";

  cacheLife("content");
  cacheTag(CACHE_TAGS.content, CACHE_TAGS.articles);

  return cms.operations.content.listArticleCategories({});
}
