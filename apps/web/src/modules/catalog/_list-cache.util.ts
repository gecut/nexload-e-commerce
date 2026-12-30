import { CACHE_TAGS } from "@repo/contracts/cache-tags";

import type { CatalogState } from "./_state.util";

type ListQuery = {
  inStock?: boolean;
  onSale?: boolean;
  sort?: CatalogState["sort"];
};

type KnownChoices = {
  brands: ReadonlyArray<{ slug: string }>;
  tags: ReadonlyArray<{ slug: string }>;
};

const sharedPageLimit = 20;

/** The tags of the reasons beside `products` why this list can hold other products, or hold them in another order. */
export function listTags({ inStock = false, onSale = false, sort = "newest" }: ListQuery): string[] {
  const byPrice = onSale || sort === "price-asc" || sort === "price-desc";

  return [
    ...(byPrice ? [CACHE_TAGS.productPrices] : []),
    // The sale filter shows only what is in stock.
    ...(inStock || onSale ? [CACHE_TAGS.productStock] : []),
    ...(sort === "best-selling" ? [CACHE_TAGS.productSales] : []),
  ];
}

/**
 * Whether a view is one of a limited number that visitors share. Free text, a price, a pile of filters or a made-up slug
 * gives a new view each time: cached, one visitor could push every page of the shop out of the memory.
 */
export function isSharedView(state: CatalogState, known: KnownChoices): boolean {
  if (state.q !== "" || state.min !== null || state.max !== null) return false;
  if (state.page > sharedPageLimit || state.brand.length + state.tag.length > 1) return false;

  return state.brand.every((slug) => known.brands.some((brand) => brand.slug === slug))
    && state.tag.every((slug) => known.tags.some((tag) => tag.slug === slug));
}
