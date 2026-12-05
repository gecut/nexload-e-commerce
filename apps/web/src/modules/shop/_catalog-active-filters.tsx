"use client";

import type { ReactNode } from "react";

import { Chip } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { CloseCircle as CloseIcon } from "@solar-icons/react-perf/category/ui/Linear";

import { formatNumber } from "@/shared/lib/format";
import { TomanIcon } from "@/shared/ui/toman-icon";

import type { CatalogAction } from "./_catalog-state";

import { CatalogActionLink } from "./_catalog-action-link";
import { useCatalogData, useCatalogStatus } from "./_catalog-context";

type FilterChip = {
  action: CatalogAction;
  ariaLabel: string;
  key: string;
  label: ReactNode;
};

export function CatalogActiveFilters() {
  const { filters, routeCategory } = useCatalogStatus();
  const { facets } = useCatalogData();
  const chips: FilterChip[] = [];

  if (filters.q) {
    const qLabel = `جست‌وجو: ${filters.q}`;
    chips.push({
      action: { type: "search", query: "" },
      ariaLabel: `حذف ${qLabel}`,
      key: "q",
      label: qLabel,
    });
  }
  const activeCategory = filters.category ?? routeCategory;

  if (activeCategory) {
    const catLabel = facets.categories.find((item) => item.slug === activeCategory)?.title ?? activeCategory;
    chips.push({
      action: { type: "filters", patch: { category: null } },
      ariaLabel: `حذف دسته ${catLabel}`,
      key: "category",
      label: catLabel,
    });
  }
  if (filters.min !== null) {
    chips.push({
      action: { type: "filters", patch: { min: null } },
      ariaLabel: `حذف از ${formatNumber(filters.min)} تومان`,
      key: "min",
      label: (
        <span className="inline-flex items-center gap-1">
          <span>از {formatNumber(filters.min)}</span>
          <span className="sr-only">تومان</span>
          <TomanIcon className="size-3" />
        </span>
      ),
    });
  }
  if (filters.max !== null) {
    chips.push({
      action: { type: "filters", patch: { max: null } },
      ariaLabel: `حذف تا ${formatNumber(filters.max)} تومان`,
      key: "max",
      label: (
        <span className="inline-flex items-center gap-1">
          <span>تا {formatNumber(filters.max)}</span>
          <span className="sr-only">تومان</span>
          <TomanIcon className="size-3" />
        </span>
      ),
    });
  }
  for (const tag of filters.tag) {
    const tagLabel = facets.tags.find((item) => item.slug === tag)?.title ?? tag;
    chips.push({
      action: { type: "filters", patch: { tag: filters.tag.filter((item) => item !== tag) } },
      ariaLabel: `حذف برچسب ${tagLabel}`,
      key: `tag:${tag}`,
      label: tagLabel,
    });
  }

  if (!chips.length && filters.sort === "newest") return null;

  return (
    <nav aria-label="فیلترهای فعال" className="flex flex-wrap items-center gap-2 py-4">
      {chips.map((chip) => (
        <CatalogActionLink
          key={chip.key}
          action={chip.action}
          aria-label={chip.ariaLabel}
          className="group inline-flex min-h-control-sm max-w-full items-center aria-disabled:opacity-50"
        >
          <Chip
            className="h-control-sm max-w-full gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 type-label text-accent transition-colors duration-fast group-hover:bg-accent/20 group-hover:border-accent/50"
            color="accent"
            variant="soft"
          >
            <span className="min-w-0 wrap-anywhere whitespace-normal">{chip.label}</span>
            <span
              aria-hidden="true"
              className="flex size-4 shrink-0 items-center justify-center rounded-full bg-accent/20 text-accent transition-colors group-hover:bg-accent group-hover:text-accent-foreground"
            >
              <CloseIcon className="size-2.5" />
            </span>
          </Chip>
        </CatalogActionLink>
      ))}

      {chips.length > 0 ? (
        <CatalogActionLink
          action={{ type: "reset" }}
          className={buttonVariants({
            className: "min-h-control-sm type-caption text-muted hover:text-foreground active:scale-95 aria-disabled:opacity-50",
            size: "sm",
            variant: "tertiary",
          })}
        >
          پاک کردن همه
        </CatalogActionLink>
      ) : null}
    </nav>
  );
}
