"use client";

import { Chip } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { CloseCircle } from "@solar-icons/react-perf/category/ui/Linear";

import { CatalogActionLink } from "./_action-link.comp.client";
import { useCatalogData, useCatalogStatus } from "./_context.hook.client";
import { activeFilters } from "./_filter-labels.util";

/** One chip per active filter; a press takes that filter off. The category is missing here: the page title names it. */
export function CatalogActiveFilters() {
  const { filters } = useCatalogStatus();
  const { facets } = useCatalogData();
  const active = activeFilters({ ...filters, category: null }, facets);

  if (active.length === 0) return null;

  return (
    <nav
      aria-label="فیلترهای فعال"
      className="flex flex-wrap items-center gap-2 py-4"
    >
      {active.map((filter) => (
        <CatalogActionLink
          key={filter.key}
          action={filter.remove}
          aria-label={`برداشتن فیلتر ${filter.label}`}
          className="group min-h-control-sm inline-flex max-w-full items-center aria-disabled:opacity-50"
        >
          <Chip
            className="h-control-sm rounded-soft bg-accent/10 type-label text-accent duration-fast pointer-fine:group-hover:bg-accent/20 max-w-full gap-2 px-3 py-1 transition-colors"
            color="accent"
            variant="soft"
          >
            <span className="min-w-0 wrap-anywhere whitespace-normal">
              {filter.label}
            </span>
            <CloseCircle aria-hidden="true" className="size-4 shrink-0" />
          </Chip>
        </CatalogActionLink>
      ))}

      <CatalogActionLink
        action={{ type: "reset" }}
        className={buttonVariants({
          className:
            "min-h-control-sm type-caption text-muted hover:text-foreground active:scale-95 aria-disabled:opacity-50",
          size: "sm",
          variant: "tertiary",
        })}
      >
        پاک کردن همه
      </CatalogActionLink>
    </nav>
  );
}
