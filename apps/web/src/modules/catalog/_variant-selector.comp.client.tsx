"use client";

import { Label, ListBox, RadioGroup, Select } from "@heroui/react";

import { formatNumber } from "@/shared/lib";
import { RadioTile, TomanIcon } from "@/shared/ui";

import type { OfferedVariant } from "./_purchase-state.util";

/** At most this many variants render as tiles; more use a select. */
const maxTileVariants = 6;

export type VariantSelectorProps = {
  /** A price beside each name would say nothing. */
  haveOnePrice: boolean;
  onSelect: (variantId: string) => void;
  selected: Pick<OfferedVariant, "id" | "title">;
  variants: ReadonlyArray<Pick<OfferedVariant, "id" | "inCartQuantity" | "isSoldOut" | "title" | "unitPrice">>;
};

function SoldOutMark() {
  return <span className="text-muted type-label shrink-0">ناموجود</span>;
}

/** The models of the product. A sold-out one can be chosen too: its price and its back-in-stock request show below. */
export function VariantSelector({
  haveOnePrice,
  onSelect,
  selected,
  variants,
}: VariantSelectorProps) {
  const selectedId = String(selected.id);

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
              const inCart = variant.inCartQuantity;

              return (
                <ListBox.Item
                  key={String(variant.id)}
                  id={String(variant.id)}
                  textValue={`${variant.title} - ${formatNumber(variant.unitPrice)} تومان${
                    variant.isSoldOut ? " (ناموجود)" : ""
                  }${inCart > 0 ? ` (در سبد: ${formatNumber(inCart)})` : ""}`}
                >
                  <Label className="flex min-w-0 items-center justify-between gap-2 font-semibold wrap-anywhere">
                    <span
                      className={variant.isSoldOut ? "text-muted" : undefined}
                    >
                      {variant.title}
                    </span>
                    {variant.isSoldOut ? <SoldOutMark /> : null}
                    {inCart > 0 ? (
                      <span className="text-accent type-label">
                        ({formatNumber(inCart)} در سبد)
                      </span>
                    ) : null}
                  </Label>
                  <span className="text-muted type-caption inline-flex items-center gap-1">
                    {formatNumber(variant.unitPrice)}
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
          const inCart = variant.inCartQuantity;

          return (
            <RadioTile
              key={String(variant.id)}
              // RadioTile owns the flat fill and the soft accent selection; a chip is a pill.
              className="type-label min-h-control-sm text-foreground inline-flex items-center gap-1.5 rounded-full px-4"
              value={String(variant.id)}
            >
              <span
                className={`max-w-48 truncate ${variant.isSoldOut ? "text-muted" : ""}`}
              >
                {variant.title}
              </span>
              {variant.isSoldOut ? <SoldOutMark /> : null}
              {haveOnePrice ? null : (
                <span className="text-muted inline-flex items-center gap-0.5 tabular-nums">
                  {formatNumber(variant.unitPrice)}
                  <TomanIcon className="size-3" />
                </span>
              )}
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
