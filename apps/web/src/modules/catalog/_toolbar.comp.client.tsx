"use client";

import { Button } from "@heroui/react";

import { formatNumber } from "@/shared/lib";

import { useCatalogCommands, useCatalogData, useCatalogStatus } from "./_context.hook.client";
import { CatalogMobileFilters } from "./_mobile-filters.comp.client";
import { catalogSortOptions } from "./_sort-options.constants";

export function CatalogToolbar() {
  const { totalItems } = useCatalogData();
  const { filters, pending } = useCatalogStatus();
  const { commit } = useCatalogCommands();

  return <div className="bg-background sticky top-20 z-sticky-bar border-y py-3 lg:static">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="type-body">{formatNumber(totalItems)} محصول</h2>
      {/* aria-disabled, not isDisabled: a disabled button drops keyboard focus to the body while the update is pending; commit ignores presses until it ends. */}
      <nav aria-label="مرتب‌سازی محصولات" className="hidden gap-1 lg:flex">{catalogSortOptions.map((option) => <Button key={option.value} aria-pressed={filters.sort === option.value} aria-disabled={pending} onPress={() => commit({ type: "sort", sort: option.value })} variant={filters.sort === option.value ? "secondary" : "ghost"}>{option.label}</Button>)}</nav>
    </div>
    <CatalogMobileFilters />
  </div>;
}
