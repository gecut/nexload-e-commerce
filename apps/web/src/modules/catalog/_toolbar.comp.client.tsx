"use client";

import { Button } from "@heroui/react";

import {
  useCatalogCommands,
  useCatalogData,
  useCatalogStatus,
} from "./_context.hook.client";
import { CatalogMobileFilters } from "./_mobile-filters.comp.client";
import { resultSummary } from "./_result-summary.util";
import { catalogSortOptions } from "./_sort-options.constants";

/** The results head: the count, summarising the quantity and category steps above, on the start side; sort as chips on the end side. It shares its height with the filter column head; space, not a hairline, sets it off from the grid. */
export function CatalogToolbar() {
  const { facets, quantityOptions, totalItems } = useCatalogData();
  const { filters, pending, routeCategory } = useCatalogStatus();
  const { commit } = useCatalogCommands();
  const categorySlug = filters.category ?? routeCategory;
  const summary = resultSummary({
    categoryTitle:
      facets.categories.find((category) => category.slug === categorySlug)
        ?.title ?? null,
    quantity: filters.qty,
    stops: quantityOptions,
    totalItems,
  });

  return (
    <div className="min-h-control flex items-center justify-between gap-3 pb-3">
      <h2 className="type-body min-w-0 tabular-nums">
        <span className="font-semibold">{summary.count}</span>
        {summary.detail ? (
          <span className="text-muted"> · {summary.detail}</span>
        ) : null}
      </h2>
      {/* aria-disabled, not isDisabled: a disabled button drops keyboard focus to the body while the update is pending; commit ignores presses until it ends. */}
      <nav
        aria-label="مرتب‌سازی محصولات"
        className="hidden shrink-0 items-center gap-1 lg:flex xl:gap-2"
      >
        <span className="text-muted type-caption me-2 hidden xl:inline">مرتب‌سازی:</span>
        {catalogSortOptions.map((option) => (
          <Button
            key={option.value}
            aria-disabled={pending}
            aria-pressed={filters.sort === option.value}
            className="text-muted aria-pressed:bg-accent-soft aria-pressed:text-accent rounded-soft type-caption px-3 font-semibold xl:px-4"
            onPress={() => commit({ type: "sort", sort: option.value })}
            size="sm"
            variant="ghost"
          >
            {option.label}
          </Button>
        ))}
      </nav>
      <CatalogMobileFilters />
    </div>
  );
}
