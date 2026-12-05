"use client";

import { useDebounceFn } from "@reactuses/core/useDebounceFn";
import { AltArrowDown as ChevronDownIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { type ReactNode, useState } from "react";

import { formatNumber } from "@/shared/lib/format";
import { TextButton } from "@/shared/ui/text-button";

import { CatalogCategoryField } from "./_catalog-category-field";
import {
  useCatalogCommands,
  useCatalogData,
  useCatalogStatus,
} from "./_catalog-context";
import { CatalogPriceField } from "./_catalog-price-field";
import { CatalogTagFields } from "./_catalog-tag-fields";

type PriceRange = { max: number | null; min: number | null };

type FilterAccordionItemProps = {
  badge?: string | number | null;
  children: ReactNode;
  defaultOpen?: boolean;
  title: string;
};

function FilterAccordionItem({
  badge,
  children,
  defaultOpen = false,
  title,
}: FilterAccordionItemProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-border/60 border-b last:border-b-0">
      {/* The flex row lets the trigger span the width (flex-1) while TextButton keeps its own width rule. */}
      <div className="flex">
        <TextButton
          aria-expanded={open}
          className="text-foreground hover:text-accent type-body flex-1 cursor-pointer items-center justify-between rounded-none py-3.5 font-semibold transition-colors select-none"
          onPress={() => setOpen((prev) => !prev)}
          type="button"
        >
          <div className="flex items-center gap-2">
            <span>{title}</span>
            {badge ? (
              <span className="bg-accent/15 text-accent type-label rounded-full px-2 py-0.5 tabular-nums">
                {badge}
              </span>
            ) : null}
          </div>
          <ChevronDownIcon
            className={`text-muted duration-base size-4 transition-transform ${
              open ? "rotate-180" : "rotate-0"
            }`}
          />
        </TextButton>
      </div>

      <div
        className={`duration-base ease-standard grid transition-[grid-template-rows,padding-bottom,opacity] ${
          open
            ? "grid-rows-[1fr] pb-4 opacity-100"
            : "grid-rows-[0fr] overflow-hidden opacity-0"
        }`}
      >
        <div className="overflow-hidden">{children}</div>
      </div>
    </div>
  );
}

export function CatalogFilters() {
  const { facets } = useCatalogData();
  const { filters, pending } = useCatalogStatus();
  const { commit } = useCatalogCommands();

  // The slider moves ahead of the debounced commit. The draft is shown only while the applied
  // range is still the one it started from, so a new URL range replaces it without a render-phase setter.
  const [priceDraft, setPriceDraft] = useState<{
    base: PriceRange;
    value: PriceRange;
  } | null>(null);
  const shownPrice =
    priceDraft &&
    priceDraft.base.min === filters.min &&
    priceDraft.base.max === filters.max
      ? priceDraft.value
      : { max: filters.max, min: filters.min };

  const debouncedCommit = useDebounceFn((range: PriceRange) => {
    commit({ patch: range, type: "filters" });
  }, 400);

  const handlePriceChange = (range: PriceRange) => {
    setPriceDraft({ base: { max: filters.max, min: filters.min }, value: range });
    debouncedCommit.run(range);
  };

  const handleReset = () => {
    debouncedCommit.cancel();
    setPriceDraft(null);
    commit({ type: "reset" });
  };

  const hasActiveFilters = Boolean(
    filters.category ||
    filters.tag.length > 0 ||
    filters.min !== null ||
    filters.max !== null ||
    filters.q,
  );

  const categoryBadge = filters.category ? "۱" : null;
  const priceBadge =
    filters.min !== null || filters.max !== null ? "فعال" : null;
  const tagBadge =
    filters.tag.length > 0 ? formatNumber(filters.tag.length) : null;

  return (
    <div className="flex flex-col">
      <div className="border-border/60 flex items-center justify-between border-b pb-3.5">
        <h2 className="text-foreground type-body font-semibold">فیلترها</h2>
        {hasActiveFilters ? (
          <TextButton
            className="text-accent type-label cursor-pointer font-semibold transition-colors hover:underline"
            isDisabled={pending}
            onPress={handleReset}
            type="button"
          >
            پاک کردن همه
          </TextButton>
        ) : null}
      </div>

      <div className="flex flex-col">
        <FilterAccordionItem badge={categoryBadge} title="دسته‌بندی‌ها">
          <CatalogCategoryField
            categories={facets.categories}
            category={filters.category}
            disabled={pending}
            hideHeader
            onChange={(category) =>
              commit({ patch: { category }, type: "filters" })
            }
          />
        </FilterAccordionItem>

        <FilterAccordionItem badge={priceBadge} title="بازه قیمت">
          <CatalogPriceField
            disabled={pending}
            hideHeader
            maximumAvailablePrice={facets.priceRange?.maximumPrice}
            maximumPrice={shownPrice.max}
            minimumAvailablePrice={facets.priceRange?.minimumPrice}
            minimumPrice={shownPrice.min}
            onChange={handlePriceChange}
          />
        </FilterAccordionItem>

        <FilterAccordionItem badge={tagBadge} title="ویژگی‌ها">
          <CatalogTagFields
            disabled={pending}
            hideHeader
            onChange={(tag) => commit({ patch: { tag }, type: "filters" })}
            selectedTags={filters.tag}
            tags={facets.tags}
          />
        </FilterAccordionItem>
      </div>
    </div>
  );
}
