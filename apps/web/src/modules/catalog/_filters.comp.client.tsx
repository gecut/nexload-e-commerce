"use client";

import { useDebounceFn } from "@reactuses/core/useDebounceFn";
import { type ReactNode, useState } from "react";

import { TextButton } from "@/shared/ui";

import {
  useCatalogCommands,
  useCatalogData,
  useCatalogStatus,
} from "./_context.hook.client";
import { CatalogPriceField } from "./_price-field.comp.client";
import { CatalogTagFields } from "./_tag-fields.comp.client";

type PriceRange = { max: number | null; min: number | null };

type FilterSectionProps = {
  children: ReactNode;
  title: string;
};

/** One filter group: a small heading, then the control. Space separates the groups: no box, no hairline, no fold. */
function FilterSection({ children, title }: FilterSectionProps) {
  return (
    <section className="py-5">
      <h3 className="text-muted type-label mb-4">{title}</h3>
      {children}
    </section>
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
    setPriceDraft({
      base: { max: filters.max, min: filters.min },
      value: range,
    });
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

  return (
    <div className="flex flex-col">
      <div className="min-h-control flex items-center justify-between gap-3 pb-3">
        <h2 className="type-body font-semibold">فیلترها</h2>
        {hasActiveFilters ? (
          <TextButton
            className="text-accent type-caption cursor-pointer font-semibold"
            isDisabled={pending}
            onPress={handleReset}
            type="button"
          >
            پاک کردن همه
          </TextButton>
        ) : null}
      </div>

      <FilterSection title="قیمت هر عدد (تومان)">
        <CatalogPriceField
          disabled={pending}
          hideHeader
          maximumAvailablePrice={facets.priceRange?.maximumPrice}
          maximumPrice={shownPrice.max}
          minimumAvailablePrice={facets.priceRange?.minimumPrice}
          minimumPrice={shownPrice.min}
          onChange={handlePriceChange}
        />
      </FilterSection>

      <FilterSection title="ویژگی‌ها">
        <CatalogTagFields
          disabled={pending}
          hideHeader
          onChange={(tag) => commit({ patch: { tag }, type: "filters" })}
          selectedTags={filters.tag}
          tags={facets.tags}
        />
      </FilterSection>
    </div>
  );
}
