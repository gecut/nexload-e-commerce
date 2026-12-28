"use client";

import { CheckboxGroup } from "@heroui/react";

import type { CatalogFilterValues } from "./_state.util";

import { inStockLabel, onSaleLabel } from "./_filter-labels.util";
import { TagChip } from "./_tag-chip.comp.client";

type Availability = Pick<CatalogFilterValues, "inStock" | "onSale">;

type CatalogAvailabilityFieldsProps = Availability & {
  disabled?: boolean;
  /** Some product is on sale now; without one the sale choice would only lead to an empty list. */
  hasSale: boolean;
  /** On the phone sheet's grey card the chips rest on white. */
  onCard?: boolean;
  onChange: (availability: Availability) => void;
};

/** «فقط موجودها» and «فقط حراج‌ها». An active sale choice stays visible after the last sale ended, so it can be taken off. */
export function CatalogAvailabilityFields({
  disabled,
  hasSale,
  inStock,
  onCard = false,
  onChange,
  onSale,
}: CatalogAvailabilityFieldsProps) {
  const offersSale = hasSale || onSale;

  return (
    <CheckboxGroup
      aria-label="موجودی و حراج"
      data-base-ui-swipe-ignore
      isDisabled={disabled}
      name="availability"
      onChange={(chosen) => onChange({ inStock: chosen.includes("inStock"), onSale: chosen.includes("onSale") })}
      value={[...(inStock ? ["inStock"] : []), ...(onSale ? ["onSale"] : [])]}
    >
      <div className={`grid gap-2 ${offersSale ? "grid-cols-2" : ""}`}>
        <TagChip fill onCard={onCard} title={inStockLabel} value="inStock" />
        {offersSale ? <TagChip fill onCard={onCard} title={onSaleLabel} value="onSale" /> : null}
      </div>
    </CheckboxGroup>
  );
}
