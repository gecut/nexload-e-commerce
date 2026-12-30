"use client";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { AddressState } from "./_address-state.provider.client";
import { CatalogFilters } from "./_filters.comp.client";
import { CatalogProvider } from "./_listing.provider.client";
import { CatalogMobileFilters } from "./_mobile-filters.comp.client";

/** The panel and the bar of a phone know nothing of the results. */
const noResults = { quantityOptions: [], resultPage: 1, totalItems: 0, totalPages: 1 };

/**
 * The filters beside the results on a wide screen, and the floating bar on a phone. They stand in the layout: the first
 * filter changes the page, and a half-typed price, an open fold and the focus must not go with it.
 */
export function ListingPanel({ facets }: { facets: AwaitedCatalogFacets }) {
  return (
    <AddressState>
      {(applied) => (
        <CatalogProvider applied={applied} facets={facets} {...noResults}>
          {/* The sticky panel scrolls inside the viewport below its lg:top-header-sticky offset. */}
          <aside
            aria-label="فیلتر محصولات"
            className="lg:sticky-aside-max-height hidden lg:sticky lg:top-header-sticky lg:block lg:self-start lg:overflow-y-auto lg:overscroll-contain"
          >
            <CatalogFilters />
          </aside>
          <CatalogMobileFilters />
        </CatalogProvider>
      )}
    </AddressState>
  );
}
