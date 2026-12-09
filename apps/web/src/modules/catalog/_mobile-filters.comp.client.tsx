"use client";

import { Button } from "@heroui/react";
import { useMediaQuery } from "@reactuses/core/useMediaQuery";
import { useUpdateEffect } from "@reactuses/core/useUpdateEffect";
import { SortVertical } from "@solar-icons/react-perf/category/arrows/Linear";
import { Tuning2 } from "@solar-icons/react-perf/category/settings/Linear";
import { type ReactNode, useRef, useState } from "react";

import { formatNumber } from "@/shared/lib";
import { DrawerSheet, useOverlay } from "@/shared/ui";

import { CatalogCategoryFields } from "./_category-fields.comp.client";
import {
  useCatalogCommands,
  useCatalogData,
  useCatalogStatus,
} from "./_context.hook.client";
import {
  CatalogFilterDraftProvider,
  useCatalogDraft,
} from "./_filter-draft.provider.client";
import { CatalogPriceField } from "./_price-field.comp.client";
import { sheetLostToOtherOverlay } from "./_sheet-lifecycle.util";
import {
  type CatalogSort,
  catalogSortOptions,
} from "./_sort-options.constants";
import { CatalogSortRadios } from "./_sort-radios.comp.client";
import { CatalogTagFields } from "./_tag-fields.comp.client";

type Kind = "filters" | "sort";
type DrawerLifecycle = {
  open: boolean;
  close: () => void;
  finish: (open: boolean) => void;
};
const titles = { filters: "فیلترها", sort: "مرتب‌سازی" };

function SheetCard({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="form-card bg-surface-secondary rounded-card grid gap-3 p-4">
      <h3 className="text-muted type-label">{title}</h3>
      {children}
    </section>
  );
}

/** Category, price and features in one sheet (owner decision 2026-12-08: no category rail above the grid). */
function FilterDrawer({ close, open, finish }: DrawerLifecycle) {
  const { facets } = useCatalogData();
  const { pending } = useCatalogStatus();
  const { draft, update, clear, apply } = useCatalogDraft();
  const applyAfterClose = useRef(false);
  const complete = (nextOpen: boolean) => {
    if (!nextOpen && applyAfterClose.current) {
      applyAfterClose.current = false;
      apply();
    }
    finish(nextOpen);
  };

  return (
    <DrawerSheet
      footer={
        <div className="gap-inline flex">
          <Button
            className="flex-1"
            isDisabled={pending}
            onPress={() => {
              applyAfterClose.current = true;
              close();
            }}
            variant="primary"
          >
            نمایش نتایج
          </Button>
          <Button isDisabled={pending} onPress={clear} variant="tertiary">
            پاک کردن
          </Button>
        </div>
      }
      onOpenChange={(open) => {
        if (!open) close();
      }}
      onOpenChangeComplete={complete}
      open={open}
      // Nearly full height, so the feature groups are not squeezed into half the screen.
      defaultSnapPoint={0.8}
      title={titles.filters}
    >
      {/* Owner decision 2026-12-09: a white sheet, each section on a grey card with no lines. */}
      <div className="grid gap-3">
        {facets.categories.length > 0 ? (
          <SheetCard title="دسته‌بندی">
            <CatalogCategoryFields
              categories={facets.categories}
              disabled={pending}
              onChange={(category) => update({ category })}
              value={draft.category}
            />
          </SheetCard>
        ) : null}
        <SheetCard title="قیمت هر عدد (تومان)">
          <CatalogPriceField
            disabled={pending}
            hideHeader
            maximumAvailablePrice={facets.priceRange?.maximumPrice}
            maximumPrice={draft.max}
            minimumAvailablePrice={facets.priceRange?.minimumPrice}
            minimumPrice={draft.min}
            onChange={update}
          />
        </SheetCard>
        <SheetCard title="ویژگی‌ها">
          <CatalogTagFields
            disabled={pending}
            onCard
            onChange={(tag) => update({ tag })}
            selectedTags={draft.tag}
            tags={facets.tags}
          />
        </SheetCard>
      </div>
    </DrawerSheet>
  );
}
function SortDrawer({ close, open, finish }: DrawerLifecycle) {
  const { filters, pending } = useCatalogStatus();
  const { commit } = useCatalogCommands();
  // The checked option follows arrow keys, but only an explicit choice
  // (a click) applies it. Dismissing the sheet discards it,
  // as the filter sheets discard an unapplied draft.
  const [focused, setFocused] = useState(filters.sort);
  const chosen = useRef<CatalogSort | null>(null);
  const complete = (nextOpen: boolean) => {
    if (!nextOpen && chosen.current !== null) {
      const sort = chosen.current;
      chosen.current = null;
      if (sort !== filters.sort) commit({ type: "sort", sort });
    }
    finish(nextOpen);
  };

  return (
    <DrawerSheet
      onOpenChange={(open) => {
        if (!open) close();
      }}
      onOpenChangeComplete={complete}
      open={open}
      title={titles.sort}
    >
      <CatalogSortRadios
        isDisabled={pending}
        onFocusChange={setFocused}
        onCommit={(sort) => {
          setFocused(sort);
          chosen.current = sort;
          close();
        }}
        value={focused}
      />
    </DrawerSheet>
  );
}
function MobileControls() {
  const { activeOverlay, closeOverlay, isOpen, openOverlay } = useOverlay();
  const [active, setActive] = useState<Kind | null>(null);
  const { filters, pending, identity } = useCatalogStatus();

  useUpdateEffect(() => {
    if (activeOverlay === "sort-sheet" || activeOverlay === "filter-sheet") {
      closeOverlay();
    }
  }, [identity]);

  const isDesktop = useMediaQuery("(min-width: 1024px)", false);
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

  const activeFilters =
    (filters.category ? 1 : 0) +
    (filters.min !== null || filters.max !== null ? 1 : 0) +
    filters.tag.length;
  const sortLabel = catalogSortOptions.find(
    (item) => item.value === filters.sort,
  )?.label;
  const press = (kind: Kind) => {
    if (pending) return;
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
          aria-disabled={pending}
          aria-haspopup="dialog"
          className="type-body min-h-12 flex-1 rounded-none font-semibold"
          onPress={() => press("filters")}
          variant="ghost"
        >
          <Tuning2 aria-hidden="true" className="size-5" />
          فیلترها
          {activeFilters > 0 ? (
            <span className="bg-accent text-accent-foreground type-label grid min-w-5 place-items-center rounded-full px-1.5 tabular-nums">
              {formatNumber(activeFilters)}
            </span>
          ) : null}
        </Button>
        {/* Flat language: the two halves of the bar need no divider; each label centres in its half. */}
        <Button
          aria-disabled={pending}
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
        <SortDrawer close={close} finish={finish} open={open} />
      ) : active ? (
        <CatalogFilterDraftProvider resetOnNavigation={false} scope="all">
          <FilterDrawer close={close} finish={finish} open={open} />
        </CatalogFilterDraftProvider>
      ) : null}
    </div>
  );
}
export function CatalogMobileFilters() {
  return <MobileControls />;
}
