"use client";

import { buttonVariants } from "@heroui/styles";
import { Magnifer } from "@solar-icons/react-perf/category/search/Linear";

import { EmptyState } from "@/shared/ui";

import { CatalogActionLink } from "./_action-link.comp.client";
import { activeFilters } from "./_filter-labels.util";
import { useCatalogData, useCatalogStatus } from "./listing.feature.client";

/** More single steps back than this are a list to read, not a way out; clearing everything stays beside them. */
const shownUndoCount = 4;

/**
 * The listing without products, with the way back: take one filter off, or all of them. A page number past the end leads to
 * the first page, because the products are there.
 */
export function CatalogEmptyResults() {
  const { facets, totalItems } = useCatalogData();
  const { filters } = useCatalogStatus();
  const active = activeFilters(filters, facets);

  if (totalItems > 0) {
    return (
      <EmptyState
        action={
          <CatalogActionLink
            action={{ page: 1, type: "page" }}
            className={buttonVariants({ size: "lg", variant: "primary" })}
          >
            رفتن به صفحه اول
          </CatalogActionLink>
        }
        className="min-h-80"
        icon={<Magnifer className="size-8" />}
        title="این صفحه محصولی ندارد"
      />
    );
  }

  return (
    <EmptyState
      action={
        <>
          <CatalogActionLink
            action={{ type: "reset" }}
            className={buttonVariants({ size: "lg", variant: "primary" })}
          >
            مشاهده همه محصولات
          </CatalogActionLink>
          {/* One filter is the same step as clearing all of them. */}
          {active.length > 1
            ? active.slice(0, shownUndoCount).map((filter) => (
                <CatalogActionLink
                  key={filter.key}
                  action={filter.remove}
                  className={buttonVariants({
                    className: "h-auto max-w-full py-2 wrap-anywhere whitespace-normal",
                    size: "lg",
                    variant: "secondary",
                  })}
                >
                  بدون «{filter.label}»
                </CatalogActionLink>
              ))
            : null}
        </>
      }
      className="min-h-80"
      description={
        active.length > 1
          ? "هیچ محصولی همهٔ این فیلترها را با هم ندارد. یکی را بردارید یا از اول شروع کنید."
          : "فیلترها را تغییر دهید یا عبارت دیگری جست‌وجو کنید."
      }
      icon={<Magnifer className="size-8" />}
      title="محصولی پیدا نشد"
    />
  );
}
