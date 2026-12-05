"use client";

import { Button } from "@heroui/react";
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
      <Button
        aria-expanded={open}
        className="text-foreground hover:text-accent flex h-auto w-full cursor-pointer items-center justify-between rounded-none px-0 py-3.5 type-body font-semibold transition-colors select-none hover:bg-transparent"
        onPress={() => setOpen((prev) => !prev)}
        type="button"
        variant="ghost"
      >
        <div className="flex items-center gap-2">
          <span>{title}</span>
          {badge ? (
            <span className="bg-accent/15 text-accent rounded-full px-2 py-0.5 type-label tabular-nums">
              {badge}
            </span>
          ) : null}
        </div>
        <ChevronDownIcon
          className={`text-muted size-4 transition-transform duration-base ${
            open ? "rotate-180" : "rotate-0"
          }`}
        />
      </Button>

      <div
        className={`grid transition-[grid-template-rows,padding-bottom,opacity] duration-base ease-standard ${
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

  const [prevPrice, setPrevPrice] = useState<{
    max: number | null;
    min: number | null;
  }>({
    max: filters.max,
    min: filters.min,
  });
  const [localPrice, setLocalPrice] = useState<{
    max: number | null;
    min: number | null;
  }>({
    max: filters.max,
    min: filters.min,
  });

  if (prevPrice.min !== filters.min || prevPrice.max !== filters.max) {
    setPrevPrice({ max: filters.max, min: filters.min });
    setLocalPrice({ max: filters.max, min: filters.min });
  }

  const debouncedCommit = useDebounceFn(
    (range: { max: number | null; min: number | null }) => {
      commit({ patch: range, type: "filters" });
    },
    400,
  );

  const handlePriceChange = (range: {
    max: number | null;
    min: number | null;
  }) => {
    setLocalPrice(range);
    debouncedCommit.run(range);
  };

  const handleReset = () => {
    debouncedCommit.cancel();
    setLocalPrice({ max: null, min: null });
    setPrevPrice({ max: null, min: null });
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
            className="text-accent cursor-pointer type-label font-semibold transition-colors hover:underline"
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
            maximumPrice={localPrice.max}
            minimumAvailablePrice={facets.priceRange?.minimumPrice}
            minimumPrice={localPrice.min}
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
