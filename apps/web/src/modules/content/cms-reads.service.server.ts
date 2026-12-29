import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import { defaultHomePage } from "@repo/contracts/cms";
import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { BRAND_NAME, buildPlaceholderSlug, fallbackNavigation, safeDecodeSlug } from "@/shared/lib";
import { cms, logWebError } from "@/shared/lib/server";
import { isDefinedError } from "@nexload-sdk/payload-operations/errors";

import type { LegalPageKey, SiteChrome } from "./site-chrome.types";

import { fallbackSiteChrome } from "./site-chrome-fallback.constants";

export type { SiteChrome } from "./site-chrome.types";

type Landing = Awaited<ReturnType<typeof cms.operations.content.getLanding>>;

// The last answers of the CMS, kept for the time it does not answer. The home page and the frame of the site are the two
// reads that must never fail, and a neutral fallback must never replace what the shop has already shown. The fallback is
// left for a build, which reaches no CMS, and for a process that has not seen the CMS yet. One process serves the shop.
let lastLanding: Landing | null = null;
let lastSiteChrome: SiteChrome | null = null;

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
    lastLanding = await cms.operations.content.getLanding({});

    return lastLanding;
  } catch (error) {
    // The shortest profile wins, so the CMS is asked again soon.
    cacheLife("fallback");
    logWebError(
      {
        component: "content",
        durationMs: Math.round(performance.now() - startedAt),
        event: "content.landing.failed",
      },
      error,
      "Landing data unavailable; using the last one",
    );

    return lastLanding ?? {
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
    lastSiteChrome = await cms.operations.content.getSiteChrome({});

    return lastSiteChrome;
  } catch (error) {
    // The shortest profile wins, so the CMS is asked again soon.
    cacheLife("fallback");
    logWebError(
      {
        component: "content",
        durationMs: Math.round(performance.now() - startedAt),
        event: "content.site_chrome.failed",
      },
      error,
      "Site chrome unavailable; using the last one",
    );

    return lastSiteChrome ?? fallbackSiteChrome;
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
  if (cleanSlug === buildPlaceholderSlug) return null;

  try {
    return await cms.operations.content.getPage({ slug: cleanSlug });
  } catch (error) {
    if (isDefinedError(error, "NOT_FOUND")) return null;
    throw error;
  }
}

// Only a missing article becomes `null`, as above.
export async function getArticle(slug: string) {
  "use cache";

  cacheLife("content");
  const cleanSlug = safeDecodeSlug(slug);
  cacheTag(CACHE_TAGS.content, CACHE_TAGS.article(cleanSlug));
  if (cleanSlug === buildPlaceholderSlug) return null;

  try {
    return await cms.operations.content.getArticle({ slug: cleanSlug });
  } catch (error) {
    if (isDefinedError(error, "NOT_FOUND")) return null;
    throw error;
  }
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
