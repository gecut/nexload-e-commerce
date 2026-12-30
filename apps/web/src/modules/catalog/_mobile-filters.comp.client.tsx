"use client";

import { Button } from "@heroui/react";
import { useMediaQuery } from "@reactuses/core/useMediaQuery";
import { useUpdateEffect } from "@reactuses/core/useUpdateEffect";
import { SortVertical } from "@solar-icons/react-perf/category/arrows/Linear";
import { Tuning2 } from "@solar-icons/react-perf/category/settings/Linear";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { formatNumber } from "@/shared/lib";
import { useAfterLoad } from "@/shared/lib/client";
import { useOverlay } from "@/shared/ui";

import { useCatalogData, useCatalogStatus } from "./_context.hook.client";
import { CatalogFilterDraftProvider } from "./_filter-draft.provider.client";
import { activeFilters } from "./_filter-labels.util";
import { ListingPlaceContext } from "./_listing-place.hook.client";
import { sheetLostToOtherOverlay } from "./_sheet-lifecycle.util";
import { catalogSortOptions } from "./_sort-options.constants";

// Closed when the page opens. The browser gets both after the page, so the first press finds them there.
const loadFilterDrawer = () => import("./_filter-drawer.comp.client").then((module) => module.CatalogFilterDrawer);
const loadSortDrawer = () => import("./_sort-drawer.comp.client").then((module) => module.CatalogSortDrawer);
const CatalogFilterDrawer = dynamic(loadFilterDrawer, { ssr: false });
const CatalogSortDrawer = dynamic(loadSortDrawer, { ssr: false });

type Kind = "filters" | "sort";

export function CatalogMobileFilters() {
  const { activeOverlay, closeOverlay, isOpen, openOverlay } = useOverlay();
  const [active, setActive] = useState<Kind | null>(null);
  const { facets } = useCatalogData();
  const { filters, identity } = useCatalogStatus();

  useUpdateEffect(() => {
    if (activeOverlay === "sort-sheet" || activeOverlay === "filter-sheet") {
      closeOverlay();
    }
  }, [identity]);

  const isDesktop = useMediaQuery("(min-width: 1024px)", false);
  const afterLoad = useAfterLoad();

  useEffect(() => {
    if (!afterLoad || isDesktop) return;
    // Only to have them in the cache: a failure shows with the press, which loads again.
    Promise.all([loadFilterDrawer(), loadSortDrawer()]).catch(() => {});
  }, [afterLoad, isDesktop]);

  useUpdateEffect(() => {
    if (
      isDesktop &&
      (activeOverlay === "sort-sheet" || activeOverlay === "filter-sheet")
    ) {
      closeOverlay();
      setActive(null);
    }
  }, [isDesktop]);

  useUpdateEffect(() => {
    if (active && sheetLostToOtherOverlay(activeOverlay)) {
      setActive(null);
    }
  }, [activeOverlay]);

  const close = () => closeOverlay();
  const finish = (nextOpen: boolean) => {
    if (!nextOpen) setActive(null);
  };

  const open =
    active === "sort"
      ? isOpen("sort-sheet")
      : Boolean(active && isOpen("filter-sheet"));

  // The search has its own field, so the badge counts only what the sheet holds.
  const activeCount = activeFilters({ ...filters, q: "" }, facets).length;
  const sortLabel = catalogSortOptions.find(
    (item) => item.value === filters.sort,
  )?.label;
  const press = (kind: Kind) => {
    setActive(kind);
    openOverlay(kind === "sort" ? "sort-sheet" : "filter-sheet");
  };

  return (
    <div className="lg:hidden">
      {/* Floats in the thumb zone, so filtering never needs a scroll back to the top. */}
      {/* flat-exception: floating layer. The bar floats over the grid, so it takes shadow-overlay and no edge line. */}
      <div
        data-mobile-filter-bar=""
        className="z-sticky-bar bg-surface shadow-overlay rounded-soft-lg mobile-filter-bar-safe-offset fixed inset-x-6 mx-auto flex max-w-sm overflow-hidden"
      >
        <Button
          aria-haspopup="dialog"
          className="type-body min-h-12 flex-1 rounded-none font-semibold"
          onPress={() => press("filters")}
          variant="ghost"
        >
          <Tuning2 aria-hidden="true" className="size-5" />
          فیلترها
          {activeCount > 0 ? (
            <span className="bg-accent text-accent-foreground type-label grid min-w-5 place-items-center rounded-full px-1.5 tabular-nums">
              {formatNumber(activeCount)}
            </span>
          ) : null}
        </Button>
        {/* Flat language: the two halves of the bar need no divider; each label centres in its half. */}
        <Button
          aria-haspopup="dialog"
          className="type-body min-h-12 flex-1 rounded-none font-semibold"
          onPress={() => press("sort")}
          variant="ghost"
        >
          <SortVertical aria-hidden="true" className="size-5" />
          {sortLabel}
        </Button>
      </div>
      {active === "sort" ? (
        <CatalogSortDrawer close={close} finish={finish} open={open} />
      ) : active ? (
        // The sheet opens folded each time: what the visitor opened in the panel of the desktop does not count here.
        <ListingPlaceContext value={null}>
          <CatalogFilterDraftProvider resetOnNavigation={false} scope="all">
            <CatalogFilterDrawer close={close} finish={finish} open={open} />
          </CatalogFilterDraftProvider>
        </ListingPlaceContext>
      ) : null}
    </div>
  );
}
