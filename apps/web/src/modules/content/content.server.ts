import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import {
  defaultStoreName,
  fallbackNavigation,
} from "@/shared/config/site";
import { cms } from "@/shared/lib/cms.server";
import { logWebError } from "@/shared/lib/logging";
import { isDefinedError } from "@nexload-sdk/payload-operations/errors";

type LegalPageKey = Parameters<typeof cms.operations.content.getLegalPage>[0]["key"];

type SiteChromeOutput = Awaited<ReturnType<typeof cms.operations.content.getSiteChrome>>;

type LegalLink = { key: LegalPageKey; title: string };

export type SiteChrome = Omit<SiteChromeOutput, "legalLinks"> & { legalLinks: LegalLink[] };

// The contract types a legal title as nullable, while its schema rejects null; a link without a title is dropped.
function hasTitle<T extends { title: string | null }>(item: T): item is T & { title: string } {
  return item.title !== null;
}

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

export async function getSiteChrome(): Promise<SiteChrome> {
  "use cache";

  cacheLife("content");
  cacheTag(CACHE_TAGS.global("legal-pages"), CACHE_TAGS.navigation, CACHE_TAGS.storeSettings);

  const startedAt = performance.now();

  try {
    const chrome = await cms.operations.content.getSiteChrome({});

    return { ...chrome, legalLinks: chrome.legalLinks.filter(hasTitle) };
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

    return {
      legalLinks: [],
      navigation: [...fallbackNavigation],
      storeName: defaultStoreName,
      supportEmail: null,
      supportPhone: null,
      trust: { enamad: null, samandehi: null },
    };
  }
}

// Only a missing page becomes `null`; any other failure propagates so the cache never stores it as a 404.
export async function getLegalPage(key: LegalPageKey) {
  "use cache";

  cacheLife("content");
  cacheTag(CACHE_TAGS.global("legal-pages"));

  try {
    const page = await cms.operations.content.getLegalPage({ key });

    return hasTitle(page) ? page : null;
  } catch (error) {
    if (isDefinedError(error, "NOT_FOUND")) return null;
    throw error;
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
