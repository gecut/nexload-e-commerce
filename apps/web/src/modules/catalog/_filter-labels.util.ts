import { formatMoney } from "@/shared/lib";

import type { CatalogAction, CatalogFilterValues, CatalogState } from "./_state.util";
import type { AwaitedCatalogFacets } from "./awaited.types";

export const inStockLabel = "فقط موجودها";
export const onSaleLabel = "فقط حراج‌ها";

/** One filter in the URL: its name for the visitor and the action that takes only this one off. */
export type ActiveFilter = { key: string; label: string; remove: CatalogAction };

type NamedFacets = Pick<AwaitedCatalogFacets, "brands" | "categories" | "tags">;

function without(key: string, label: string, patch: Partial<CatalogFilterValues>): ActiveFilter {
  return { key, label, remove: { patch, type: "filters" } };
}

/** The title of a slug; a slug from an old link that is no longer listed still gets a name, so it can be taken off. */
function titleOf(items: ReadonlyArray<{ slug: string; title: string }>, slug: string): string {
  return items.find((item) => item.slug === slug)?.title ?? slug;
}

/** Every filter that narrows the listing now, in the order of the filter panel. */
export function activeFilters(filters: CatalogState, facets: NamedFacets): ActiveFilter[] {
  return [
    ...(filters.q
      ? [{ key: "q", label: `جست‌وجو: ${filters.q}`, remove: { query: "", type: "search" } as const }]
      : []),
    ...(filters.category
      ? [without("category", titleOf(facets.categories, filters.category), { category: null })]
      : []),
    ...filters.brand.map((slug) => (
      without(`brand:${slug}`, titleOf(facets.brands, slug), { brand: filters.brand.filter((item) => item !== slug) })
    )),
    ...(filters.inStock ? [without("inStock", inStockLabel, { inStock: false })] : []),
    ...(filters.onSale ? [without("onSale", onSaleLabel, { onSale: false })] : []),
    ...(filters.min === null ? [] : [without("min", `از ${formatMoney(filters.min)}`, { min: null })]),
    ...(filters.max === null ? [] : [without("max", `تا ${formatMoney(filters.max)}`, { max: null })]),
    ...filters.tag.map((slug) => (
      without(`tag:${slug}`, titleOf(facets.tags, slug), { tag: filters.tag.filter((item) => item !== slug) })
    )),
  ];
}

/**
 * Without a sale the choice would only lead to an empty list. While it is on it stays after the last sale ended, so it can
 * be taken off.
 */
export function offersSaleFilter({ onSale }: Pick<CatalogFilterValues, "onSale">, { hasSale }: Pick<AwaitedCatalogFacets, "hasSale">): boolean {
  return hasSale || onSale;
}
