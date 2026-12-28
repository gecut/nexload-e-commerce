import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import { defaultHomePage } from "@repo/contracts/cms";
import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { BRAND_NAME, fallbackNavigation, safeDecodeSlug } from "@/shared/lib";
import { cms, logWebError } from "@/shared/lib/server";
import { isDefinedError } from "@nexload-sdk/payload-operations/errors";

import type { LegalPageKey, SiteChrome } from "./site-chrome.types";

import { fallbackSiteChrome } from "./site-chrome-fallback.constants";

export type { SiteChrome } from "./site-chrome.types";

export async function getLandingData() {
  "use cache";

  cacheLife("catalog");
  cacheTag(
    CACHE_TAGS.content,
    CACHE_TAGS.catalog,
    CACHE_TAGS.products,
    CACHE_TAGS.categories,
    CACHE_TAGS.brands,
    CACHE_TAGS.contactChannels,
    CACHE_TAGS.global("home-page"),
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
      "Landing data unavailable; using the default landing",
    );

    return {
      brands: [],
      categories: [],
      contactChannels: [],
      faqs: [],
      featuredProducts: [],
      home: defaultHomePage,
      latestArticles: [],
      navigation: [...fallbackNavigation],
      storeName: BRAND_NAME,
    };
  }
}

/** The draft of the home page, or why there is none: `denied` is a bad or old token. */
export type LandingPreview =
  | { landing: Awaited<ReturnType<typeof cms.operations.content.getLanding>>; state: "ready" }
  | { state: "denied" }
  | { state: "unavailable" };

/** Reads the home page draft for the panel preview. Never cached: every refresh must show the last save. */
export async function getLandingPreview(previewToken: string): Promise<LandingPreview> {
  const startedAt = performance.now();

  try {
    return { landing: await cms.operations.content.getLanding({ previewToken }), state: "ready" };
  } catch (error) {
    if (isDefinedError(error, "FORBIDDEN")) return { state: "denied" };
    logWebError(
      {
        component: "content",
        durationMs: Math.round(performance.now() - startedAt),
        event: "content.landing_preview.failed",
      },
      error,
      "Home page preview unavailable",
    );

    return { state: "unavailable" };
  }
}

export async function getSiteChrome(): Promise<SiteChrome> {
  "use cache";

  cacheLife("content");
  cacheTag(
    CACHE_TAGS.categories,
    CACHE_TAGS.contactChannels,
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
