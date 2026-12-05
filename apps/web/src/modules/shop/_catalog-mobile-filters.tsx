"use client";

import { Button, Label, Radio, RadioGroup } from "@heroui/react";
import { useMediaQuery } from "@reactuses/core/useMediaQuery";
import { useUpdateEffect } from "@reactuses/core/useUpdateEffect";
import { useRef, useState } from "react";

import { formatNumber } from "@/shared/lib/format";
import { DrawerSheet } from "@/shared/ui/drawer";
import { useOverlay } from "@/shared/ui/overlay";

import type { CatalogDraftScope } from "./_catalog-draft";

import { CatalogCategoryField } from "./_catalog-category-field";
import {
  useCatalogCommands,
  useCatalogData,
  useCatalogStatus,
} from "./_catalog-context";
import {
  CatalogFilterDraftProvider,
  useCatalogDraft,
} from "./_catalog-filter-draft-provider";
import { CatalogPriceField } from "./_catalog-price-field";
import { catalogSortOptions } from "./_catalog-query";
import { sheetLostToOtherOverlay } from "./_catalog-sheet-lifecycle";
import { CatalogTagFields } from "./_catalog-tag-fields";

type Kind = "category" | "price" | "tags" | "sort";
type DrawerLifecycle = {
  open: boolean;
  close: () => void;
  finish: (open: boolean) => void;
};
type FilterDrawerProps = DrawerLifecycle & { kind: Exclude<Kind, "sort"> };
const titles = {
  category: "دسته‌بندی",
  price: "بازه قیمت",
  tags: "ویژگی‌ها",
  sort: "مرتب‌سازی",
};
function FilterDrawer({ kind, close, open, finish }: FilterDrawerProps) {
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
            اعمال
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
      title={titles[kind]}
    >
      {kind === "category" ? (
        <CatalogCategoryField
          categories={facets.categories}
          category={draft.category}
          disabled={pending}
          onChange={(category) => update({ category })}
        />
      ) : null}
      {kind === "price" ? (
        <CatalogPriceField
          disabled={pending}
          maximumAvailablePrice={facets.priceRange?.maximumPrice}
          maximumPrice={draft.max}
          minimumAvailablePrice={facets.priceRange?.minimumPrice}
          minimumPrice={draft.min}
          onChange={update}
        />
      ) : null}
      {kind === "tags" ? (
        <CatalogTagFields
          disabled={pending}
          onChange={(tag) => update({ tag })}
          selectedTags={draft.tag}
          tags={facets.tags}
        />
      ) : null}
    </DrawerSheet>
  );
}
function SortDrawer({ close, open, finish }: DrawerLifecycle) {
  const { filters, pending } = useCatalogStatus();
  const { commit } = useCatalogCommands();
  const selected = useRef<(typeof catalogSortOptions)[number]["value"] | null>(
    null,
  );
  const complete = (nextOpen: boolean) => {
    if (!nextOpen && selected.current !== null) {
      const sort = selected.current;
      selected.current = null;
      commit({ type: "sort", sort });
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
      <RadioGroup
        aria-label="مرتب‌سازی"
        data-base-ui-swipe-ignore
        isDisabled={pending}
        onChange={(value) => {
          const option = catalogSortOptions.find(
            (item) => item.value === value,
          );

          if (option) {
            selected.current = option.value;
            close();
          }
        }}
        value={filters.sort}
      >
        {catalogSortOptions.map((option) => (
          <Radio key={option.value} value={option.value}>
            <Radio.Content>
              <Radio.Control>
                <Radio.Indicator />
              </Radio.Control>
              <Label>{option.label}</Label>
            </Radio.Content>
          </Radio>
        ))}
      </RadioGroup>
    </DrawerSheet>
  );
}
function MobileControls() {
  const { activeOverlay, closeOverlay, isOpen, openOverlay } = useOverlay();
  const [active, setActive] = useState<Kind | null>(null);
  const { facets } = useCatalogData();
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

  const summary = {
    category: facets.categories.find((item) => item.slug === filters.category)
      ?.title,
    price: filters.min !== null || filters.max !== null ? "فعال" : undefined,
    tags: filters.tag.length ? formatNumber(filters.tag.length) : undefined,
    sort: catalogSortOptions.find((item) => item.value === filters.sort)?.label,
  };

  return (
    <div className="lg:hidden">
      <div className="flex gap-2 overflow-x-auto py-2">
        {(["category", "price", "tags", "sort"] as const).map((kind) => (
          <Button
            key={kind}
            aria-haspopup="dialog"
            // aria-disabled, not isDisabled: a disabled button drops keyboard focus to the body while the update is pending.
            aria-disabled={pending}
            className="min-h-11 shrink-0"
            onPress={() => {
              if (pending) return;
              setActive(kind);
              if (kind === "sort") {
                openOverlay("sort-sheet");
              } else {
                openOverlay("filter-sheet");
              }
            }}
            variant={summary[kind] ? "secondary" : "ghost"}
          >
            {titles[kind]}
            {summary[kind] ? `: ${summary[kind]}` : ""}
          </Button>
        ))}
      </div>
      {active === "sort" ? (
        <SortDrawer close={close} finish={finish} open={open} />
      ) : active ? (
        <CatalogFilterDraftProvider
          resetOnNavigation={false}
          scope={active satisfies CatalogDraftScope}
        >
          <FilterDrawer
            close={close}
            finish={finish}
            kind={active}
            open={open}
          />
        </CatalogFilterDraftProvider>
      ) : null}
    </div>
  );
}
export function CatalogMobileFilters() {
  return <MobileControls />;
}
