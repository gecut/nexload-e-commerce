"use client";

import { Checkbox, CheckboxGroup, Label } from "@heroui/react";

import { formatNumber } from "@/shared/lib";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { FilterFold } from "./_filter-fold.comp.client";

type CatalogBrandFieldsProps = {
  brands: AwaitedCatalogFacets["brands"];
  disabled?: boolean;
  onChange: (brands: string[]) => void;
  selectedBrands: string[];
};

/** The one chosen brand by name, or the row's own name beside the count of the choices. */
function foldLabel(brands: CatalogBrandFieldsProps["brands"], selected: readonly string[]): string {
  if (selected.length === 0) return "همهٔ برندها";
  const only = selected.length === 1 ? brands.find((brand) => brand.slug === selected[0]) : undefined;

  return only?.title ?? "برندهای انتخاب‌شده";
}

/**
 * The brand filter: several brands at once, folded like the categories. Each row carries how many products the whole shop
 * has of that brand; the number does not follow the other filters. A shop without brands shows nothing of this.
 */
export function CatalogBrandFields({ brands, disabled, onChange, selectedBrands }: CatalogBrandFieldsProps) {
  return (
    <FilterFold count={selectedBrands.length} label={foldLabel(brands, selectedBrands)}>
      <CheckboxGroup
        aria-label="برند"
        className="gap-1"
        data-base-ui-swipe-ignore
        isDisabled={disabled}
        name="brand"
        onChange={onChange}
        value={selectedBrands}
      >
        {brands.map((brand) => (
          <Checkbox key={brand.slug} className="m-0 w-full" value={brand.slug}>
            <Checkbox.Content className="min-h-control-sm w-full">
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Label className="min-w-0 flex-1 wrap-anywhere">{brand.title}</Label>
              <span className="text-muted type-caption shrink-0 tabular-nums">
                {formatNumber(brand.count)}
                <span className="sr-only"> محصول در فروشگاه</span>
              </span>
            </Checkbox.Content>
          </Checkbox>
        ))}
      </CheckboxGroup>
    </FilterFold>
  );
}
