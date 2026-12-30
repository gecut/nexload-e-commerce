"use client";

import { useDebounceFn } from "@reactuses/core/useDebounceFn";
import { type ReactNode, useState } from "react";

import { TextButton } from "@/shared/ui";

import { CatalogAvailabilityFields } from "./_availability-fields.comp.client";
import { CatalogBrandFields } from "./_brand-fields.comp.client";
import { CatalogCategoryFields } from "./_category-fields.comp.client";
import {
  useCatalogCommands,
  useCatalogData,
  useCatalogStatus,
} from "./_context.hook.client";
import { activeFilters } from "./_filter-labels.util";
import { CatalogPriceField } from "./_price-field.comp.client";
import { CatalogTagFields } from "./_tag-fields.comp.client";

type PriceRange = { max: number | null; min: number | null };

type FilterSectionProps = {
  children: ReactNode;
  title: string;
};

/** One filter group: a small heading, then the control. Space separates the groups: no hairline. */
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
  const { filters } = useCatalogStatus();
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
    // From here on the address says what is applied. The panel outlives the page, so a draft that stayed would show the
    // price again after the visitor went back.
    setPriceDraft(null);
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

  const hasActiveFilters = activeFilters(filters, facets).length > 0;

  return (
    // The panel takes the brand navy (owner decision 2026-12-08). tone-on-accent turns the semantic
    // colours over inside it, so the radios, chips, fields and slider keep their contrast; the
    // same controls stay white-page in the mobile sheet.
    <div className="bg-accent rounded-surface focus-on-accent">
      {/* Generous inset (owner request 2026-12-09): the navy panel needs room to breathe around its controls. */}
      <div className="tone-on-accent flex flex-col p-6">
      <div className="min-h-control flex items-center justify-between gap-3">
        <h2 className="type-body font-semibold">فیلترها</h2>
        {hasActiveFilters ? (
          <TextButton
            className="text-accent type-caption cursor-pointer font-semibold"
            onPress={handleReset}
            type="button"
          >
            پاک کردن همه
          </TextButton>
        ) : null}
      </div>

      {facets.categories.length > 0 ? (
        <FilterSection title="دسته‌بندی">
          <CatalogCategoryFields
            categories={facets.categories}
            onChange={(category) => commit({ patch: { category }, type: "filters" })}
            value={filters.category}
          />
        </FilterSection>
      ) : null}

      {facets.brands.length > 0 ? (
        <FilterSection title="برند">
          <CatalogBrandFields
            brands={facets.brands}
            onChange={(brand) => commit({ patch: { brand }, type: "filters" })}
            selectedBrands={filters.brand}
          />
        </FilterSection>
      ) : null}

      <FilterSection title="نمایش">
        <CatalogAvailabilityFields
          hasSale={facets.hasSale}
          inStock={filters.inStock}
          onChange={(availability) => commit({ patch: availability, type: "filters" })}
          onSale={filters.onSale}
        />
      </FilterSection>

      <FilterSection title="قیمت هر عدد (تومان)">
        <CatalogPriceField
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
          onChange={(tag) => commit({ patch: { tag }, type: "filters" })}
          selectedTags={filters.tag}
          tags={facets.tags}
        />
      </FilterSection>
      </div>
    </div>
  );
}
