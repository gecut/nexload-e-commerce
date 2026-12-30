"use client";

import { useRef, useState } from "react";

import type { CatalogSort } from "./_sort-options.constants";

import { useCatalogCommands, useCatalogStatus } from "./listing.feature.client";

/**
 * The order of the listing, chosen in a sheet: `value` follows the arrow keys, but only a `choose` counts, and `apply` uses
 * it once the sheet is gone. A sheet that was dismissed applies nothing, like an unapplied filter draft.
 */
export function useCatalogSort() {
  const { filters } = useCatalogStatus();
  const { commit } = useCatalogCommands();
  const [value, move] = useState(filters.sort);
  const chosen = useRef<CatalogSort | null>(null);

  function choose(sort: CatalogSort) {
    move(sort);
    chosen.current = sort;
  }

  function apply() {
    const sort = chosen.current;

    chosen.current = null;
    if (sort !== null && sort !== filters.sort) commit({ type: "sort", sort });
  }

  return { apply, choose, move, value };
}
