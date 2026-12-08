"use client";

import { Label, ListBox, RadioGroup, Select } from "@heroui/react";

import { formatNumber } from "@/shared/lib";
import { RadioTile, TomanIcon } from "@/shared/ui";

import type { PurchaseVariant } from "./_purchase-state.util";

/** At most this many variants render as tiles; more use a select. */
const maxTileVariants = 6;

export type VariantSelectorProps = {
  cartQuantities: ReadonlyMap<PurchaseVariant["id"], number>;
  onSelect: (variantId: string) => void;
  selected: PurchaseVariant;
  selectedId: string;
  variants: readonly PurchaseVariant[];
};

export function VariantSelector({
  cartQuantities,
  onSelect,
  selected,
  selectedId,
  variants,
}: VariantSelectorProps) {
  if (variants.length > maxTileVariants) {
    return (
      <Select
        fullWidth
        onChange={(value) => {
          if (value === null) return;
          onSelect(String(value));
        }}
        value={selectedId}
        variant="secondary"
      >
        <Label>انتخاب مدل</Label>
        <Select.Trigger className="rounded-soft min-h-12">
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover dir="rtl">
          <ListBox>
            {variants.map((variant) => {
              const inCart = cartQuantities.get(variant.id) ?? 0;

              return (
                <ListBox.Item
                  key={String(variant.id)}
                  id={String(variant.id)}
                  textValue={`${variant.title} - ${formatNumber(variant.price)} تومان${
                    inCart > 0 ? ` (در سبد: ${inCart})` : ""
                  }`}
                >
                  <Label className="flex min-w-0 items-center justify-between gap-2 font-semibold wrap-anywhere">
                    <span>{variant.title}</span>
                    {inCart > 0 ? (
                      <span className="text-accent type-label">
                        ({formatNumber(inCart)} در سبد)
                      </span>
                    ) : null}
                  </Label>
                  <span className="text-muted type-caption inline-flex items-center gap-1">
                    {formatNumber(variant.price)}
                    <TomanIcon className="size-3" />
                  </span>
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              );
            })}
          </ListBox>
        </Select.Popover>
      </Select>
    );
  }

  // A variant's price shows on its chip only when the variants are not all one price.
  const hasPriceSpread =
    new Set(variants.map((variant) => variant.price)).size > 1;

  return (
    <div className="grid gap-2.5">
      <p className="text-muted type-caption" id="variant-label">
        مدل:{" "}
        <span className="text-foreground font-semibold">{selected.title}</span>
      </p>
      <RadioGroup
        aria-labelledby="variant-label"
        // The radio wrapper is full width by default; chips take their own width and wrap.
        className="flex flex-row flex-wrap gap-2 *:w-auto"
        name="variant"
        onChange={onSelect}
        value={selectedId}
      >
        {variants.map((variant) => {
          const inCart = cartQuantities.get(variant.id) ?? 0;

          return (
            <RadioTile
              key={String(variant.id)}
              // RadioTile owns the flat fill and the soft accent selection; a chip is a pill.
              className="type-label min-h-control-sm text-foreground inline-flex items-center gap-1.5 rounded-full px-4"
              value={String(variant.id)}
            >
              <span className="max-w-48 truncate">{variant.title}</span>
              {hasPriceSpread ? (
                <span className="text-muted inline-flex items-center gap-0.5 tabular-nums">
                  {formatNumber(variant.price)}
                  <TomanIcon className="size-3" />
                </span>
              ) : null}
              {inCart > 0 ? (
                <span
                  aria-label={`${formatNumber(inCart)} عدد در سبد`}
                  className="bg-accent text-accent-foreground type-label grid min-w-5 place-items-center rounded-full px-1 tabular-nums"
                >
                  {formatNumber(inCart)}
                </span>
              ) : null}
            </RadioTile>
          );
        })}
      </RadioGroup>
    </div>
  );
}
