"use client";

import type { ReactNode } from "react";

import { TextButton } from "@/shared/ui";

import { CatalogAvailabilityFields } from "./_availability-fields.comp.client";
import { CatalogBrandFields } from "./_brand-fields.comp.client";
import { CatalogCategoryFields } from "./_category-fields.comp.client";
import { CatalogPriceField } from "./_price-field.comp.client";
import { CatalogTagFields } from "./_tag-fields.comp.client";
import { useCatalogFilters } from "./filters.feature.client";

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
  const { change, changePrice, facets, filters, hasActiveFilters, offersSale, price, reset } = useCatalogFilters();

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
            onPress={reset}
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
            onChange={(category) => change({ category })}
            value={filters.category}
          />
        </FilterSection>
      ) : null}

      {facets.brands.length > 0 ? (
        <FilterSection title="برند">
          <CatalogBrandFields
            brands={facets.brands}
            onChange={(brand) => change({ brand })}
            selectedBrands={filters.brand}
          />
        </FilterSection>
      ) : null}

      <FilterSection title="نمایش">
        <CatalogAvailabilityFields
          inStock={filters.inStock}
          offersSale={offersSale}
          onChange={change}
          onSale={filters.onSale}
        />
      </FilterSection>

      <FilterSection title="قیمت هر عدد (تومان)">
        <CatalogPriceField
          hideHeader
          maximumAvailablePrice={facets.priceRange?.maximumPrice}
          maximumPrice={price.max}
          minimumAvailablePrice={facets.priceRange?.minimumPrice}
          minimumPrice={price.min}
          onChange={changePrice}
        />
      </FilterSection>

      <FilterSection title="ویژگی‌ها">
        <CatalogTagFields
          onChange={(tag) => change({ tag })}
          selectedTags={filters.tag}
          tags={facets.tags}
        />
      </FilterSection>
      </div>
    </div>
  );
}
