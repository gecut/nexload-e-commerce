"use client";

import { useDebounceFn } from "@reactuses/core/useDebounceFn";
import { useState } from "react";

import type { PriceRange } from "./_price.util";
import type { CatalogFilterValues } from "./_state.util";

import { activeFilters, offersSaleFilter } from "./_filter-labels.util";
import { useCatalogCommands, useCatalogData, useCatalogStatus } from "./listing.feature.client";

/** The filters beside the results: every choice is applied at once, and a price when the visitor stops moving it. */
export function useCatalogFilters() {
  const { facets } = useCatalogData();
  const { filters } = useCatalogStatus();
  const { commit } = useCatalogCommands();

  // The slider moves ahead of the debounced commit. The draft is shown only while the applied
  // range is still the one it started from, so a new URL range replaces it without a render-phase setter.
  const [priceDraft, setPriceDraft] = useState<{
    base: PriceRange;
    value: PriceRange;
  } | null>(null);
  const price =
    priceDraft &&
    priceDraft.base.min === filters.min &&
    priceDraft.base.max === filters.max
      ? priceDraft.value
      : { max: filters.max, min: filters.min };

  const debouncedCommit = useDebounceFn((range: PriceRange) => {
    commit({ patch: range, type: "filters" });
    // From here on the address says what is applied. The panel outlives the page, so a draft that stayed would show the
    // price again after the visitor went back.
    setPriceDraft(null);
  }, 400);

  function changePrice(range: PriceRange) {
    setPriceDraft({
      base: { max: filters.max, min: filters.min },
      value: range,
    });
    debouncedCommit.run(range);
  }

  function reset() {
    debouncedCommit.cancel();
    setPriceDraft(null);
    commit({ type: "reset" });
  }

  return {
    change: (patch: Partial<CatalogFilterValues>) => commit({ patch, type: "filters" }),
    changePrice,
    facets,
    filters,
    hasActiveFilters: activeFilters(filters, facets).length > 0,
    /** Whether the visitor may choose to see only products on sale. */
    offersSale: offersSaleFilter(filters, facets),
    /** What the price controls show: already the range that is not applied yet. */
    price,
    reset,
  };
}
