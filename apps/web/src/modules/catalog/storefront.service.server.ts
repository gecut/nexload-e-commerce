import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";

import { isPossibleSlug, safeDecodeSlug } from "@/shared/lib";
import { cms, rememberProductAddress } from "@/shared/lib/server";
import { isDefinedError } from "@nexload-sdk/payload-operations/errors";

import type { CatalogState } from "./_state.util";

import { isSharedView, listTags } from "./_list-cache.util";

export type CatalogQuery = {
  brands?: string[]
  category?: string
  inStock?: boolean
  maximumPrice?: number
  minimumPrice?: number
  onSale?: boolean
  page?: number
  pageSize?: number
  query?: string
  sort?: "best-selling" | "newest" | "price-asc" | "price-desc"
  tags?: string[]
};

type Facets = Awaited<ReturnType<typeof getCatalogFacets>>;

/** The CMS checks and limits the query; an absent value means no filter. */
function readCatalog(query: CatalogQuery) {
  return cms.operations.catalog.listStorefrontProducts({
    brands: query.brands ?? [],
    inStock: query.inStock ?? false,
    onSale: query.onSale ?? false,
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

/** Next.js takes at most 128 tags for one entry; the pages of the sitemap hold more products than that. */
const maximumTaggedCards = 100;

/**
 * A list of products for callers with a closed set of queries: the arguments are the cache key, so nothing that a visitor
 * types may reach it. A view with free input goes through `getListing`.
 */
export async function getCatalog(query: CatalogQuery = {}) {
  "use cache";

  cacheLife("catalog");
  cacheTag(
    CACHE_TAGS.storefront,
    CACHE_TAGS.products,
    CACHE_TAGS.brands,
    CACHE_TAGS.categories,
    CACHE_TAGS.tags,
    ...listTags(query),
  );
  const result = await readCatalog(query);

  for (const item of result.items) rememberProductAddress(item);
  if (result.items.length < maximumTaggedCards) cacheTag(...result.items.map((item) => CACHE_TAGS.productCard(item.id)));

  return result;
}

const listingPageSize = 24;

/**
 * A page of the whole shop or of a category, `null` past the last one. Its page is stored, so every read must be a cached
 * one, and the first page is asked how many there are: a made-up number must not become a cache key.
 */
export async function getStoredListing({ category, page }: Pick<CatalogState, "category" | "page">) {
  const place = { pageSize: listingPageSize, ...(category ? { category } : {}) };
  const first = await getCatalog({ ...place, page: 1 });

  if (page === 1) return first;

  return page <= first.totalPages ? getCatalog({ ...place, page }) : null;
}

/** A view of `/shop/results`. The views that visitors share are cached; every other one costs a read of its own. */
export async function getListing(state: CatalogState, facets: Facets) {
  const query: CatalogQuery = {
    page: state.page,
    pageSize: listingPageSize,
    sort: state.sort,
    ...(state.brand.length > 0 ? { brands: state.brand } : {}),
    ...(state.category ? { category: state.category } : {}),
    ...(state.inStock ? { inStock: true } : {}),
    ...(state.max === null ? {} : { maximumPrice: state.max }),
    ...(state.min === null ? {} : { minimumPrice: state.min }),
    ...(state.onSale ? { onSale: true } : {}),
    ...(state.q ? { query: state.q } : {}),
    ...(state.tag.length > 0 ? { tags: state.tag } : {}),
  };

  if (isSharedView(state, facets)) return getCatalog(query);
  // Only for a real visit: Next.js also renders ahead, and would end the read halfway with an error in the log.
  await connection();

  return readCatalog(query);
}

// Only a missing product becomes `null`; any other failure propagates, because an error that leaves a cached function has
// lost its code in production, and a caller that guesses would show "not found" while the CMS is down.
export async function getProduct(slug: string) {
  "use cache";

  cacheLife("catalog");
  const cleanSlug = safeDecodeSlug(slug);
  cacheTag(
    CACHE_TAGS.storefront,
    CACHE_TAGS.product(cleanSlug),
    CACHE_TAGS.brands,
    CACHE_TAGS.categories,
    CACHE_TAGS.tags,
    CACHE_TAGS.smsSettings,
  );

  if (!isPossibleSlug(cleanSlug)) return null;

  try {
    const product = await cms.operations.catalog.getProductPage({ slug: cleanSlug });

    cacheTag(CACHE_TAGS.productById(product.id));
    rememberProductAddress(product);

    return product;
  } catch (error) {
    if (isDefinedError(error, "NOT_FOUND")) return null;
    throw error;
  }
}

export async function getCatalogFacets() {
  "use cache";

  cacheLife("catalog");
  cacheTag(
    CACHE_TAGS.storefront,
    CACHE_TAGS.products,
    CACHE_TAGS.productPrices,
    CACHE_TAGS.productStock,
    CACHE_TAGS.brands,
    CACHE_TAGS.categories,
    CACHE_TAGS.tags,
  );

  return cms.operations.catalog.listStorefrontFacets({});
}
