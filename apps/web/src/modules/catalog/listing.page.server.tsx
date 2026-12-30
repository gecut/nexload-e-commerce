import { notFound } from "next/navigation";

import { rememberListing } from "@/shared/lib/server";

import type { CatalogState } from "./_state.util";

import { CatalogActiveFilters } from "./_active-filters.comp.client";
import { CatalogEmptyResults } from "./_empty-results.comp.client";
import { CatalogProvider, ResultsArrival } from "./_listing.provider.client";
import { CatalogPagination } from "./_pagination.comp.client";
import { CatalogPromoChips } from "./_promo-chips.comp.client";
import { quantityOptions } from "./_quantity-options.util";
import { CatalogResults } from "./_results.comp.client";
import { CatalogSearch } from "./_search.comp.client";
import { catalogHref } from "./_state.util";
import { CatalogToolbar } from "./_toolbar.comp.client";
import { ProductGrid } from "./product-grid.comp";
import { getCatalogFacets, getListing, getStoredListing } from "./storefront.service.server";

type ListingPageProps = {
  applied: CatalogState;
  /** A view of `/shop/results`. A page number past the end then says so; an address of its own is a missing page. */
  isResults?: boolean;
};

export async function ListingPage({ applied, isResults = false }: ListingPageProps) {
  const facets = await getCatalogFacets();
  const selectedCategory = applied.category
    ? facets.categories.find((category) => category.slug === applied.category)
    : undefined;

  if (applied.category && !selectedCategory) notFound();
  const catalog = isResults ? await getListing(applied, facets) : await getStoredListing(applied);

  if (!catalog) notFound();
  if (!isResults) rememberListing(catalogHref(applied), catalog.items);
  const options = quantityOptions(catalog.items);

  return (
    <CatalogProvider
      applied={applied}
      facets={facets}
      quantityOptions={options}
      resultPage={catalog.page}
      totalItems={catalog.totalItems}
      totalPages={catalog.totalPages}
    >
      <section aria-label="نتایج محصولات" className="min-w-0">
        <ResultsArrival href={catalogHref(applied)} />
        <CatalogToolbar />
        {/* Promotional tags are collections, not features: quick chips by the results (owner decision 2026-12-09). */}
        <CatalogPromoChips />
        {/* The site header searches the whole shop; on a category page this one searches inside it. */}
        {selectedCategory ? (
          <CatalogSearch
            className="mt-4"
            placeholder={`جست‌وجو در ${selectedCategory.title}…`}
          />
        ) : null}
        <CatalogActiveFilters />
        <CatalogResults>
          <div className="@container pt-6">
            <ProductGrid
              empty={<CatalogEmptyResults />}
              products={catalog.items}
              quantity={applied.qty}
            />
          </div>
          <CatalogPagination />
        </CatalogResults>
      </section>
    </CatalogProvider>
  );
}
