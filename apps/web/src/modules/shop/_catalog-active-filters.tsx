"use client";

import { Chip } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";

import { CatalogActionLink } from "./_catalog-action-link";
import { useCatalogData, useCatalogStatus } from "./_catalog-context";
import { formatTomanFromRials } from "./_catalog-price";

import { CloseIcon } from "@/shared/ui/icons";

import type { CatalogAction } from "./_catalog-state";

type FilterChip = { key: string; label: string; action: CatalogAction };

export function CatalogActiveFilters() {
  const { filters, routeCategory } = useCatalogStatus();
  const { facets } = useCatalogData();
  const chips: FilterChip[] = [];
  if (filters.q) chips.push({ key: "q", label: `جست‌وجو: ${filters.q}`, action: { type: "search", query: "" } });
  if (filters.category && !routeCategory) chips.push({ key: "category", label: facets.categories.find((item) => item.slug === filters.category)?.title ?? filters.category, action: { type: "filters", patch: { category: null } } });
  if (filters.min !== null) chips.push({ key: "min", label: `از ${formatTomanFromRials(filters.min)}`, action: { type: "filters", patch: { min: null } } });
  if (filters.max !== null) chips.push({ key: "max", label: `تا ${formatTomanFromRials(filters.max)}`, action: { type: "filters", patch: { max: null } } });
  for (const tag of filters.tag) chips.push({ key: `tag:${tag}`, label: facets.tags.find((item) => item.slug === tag)?.title ?? tag, action: { type: "filters", patch: { tag: filters.tag.filter((item) => item !== tag) } } });
  if (!chips.length && filters.sort === "newest") return null;
  return <nav aria-label="فیلترهای فعال" className="flex flex-wrap items-center gap-2 py-4">
    {chips.map((chip) => <CatalogActionLink key={chip.key} action={chip.action} aria-label={`حذف ${chip.label}`} className="inline-flex min-h-9 max-w-full items-center aria-disabled:opacity-50">
      <Chip className="h-9 max-w-full gap-2 px-3 py-1.5 text-sm" color="accent" variant="soft"><span className="min-w-0 wrap-anywhere whitespace-normal">{chip.label}</span><CloseIcon className="size-3.5 shrink-0" /></Chip>
    </CatalogActionLink>)}
    <CatalogActionLink action={{ type: "reset" }} className={buttonVariants({ className: "min-h-9 aria-disabled:opacity-50", size: "sm", variant: "tertiary" })}>پاک کردن همه</CatalogActionLink>
  </nav>;
}
