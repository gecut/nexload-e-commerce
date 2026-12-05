"use client";

import { cn, Label, ListBox, RadioGroup, Select } from "@heroui/react";

import { formatNumber } from "@/shared/lib/format";
import { RadioTile } from "@/shared/ui/radio-tile";
import { TomanIcon } from "@/shared/ui/toman-icon";

import type { PurchaseVariant } from "./_purchase-state";

import { LOW_STOCK_THRESHOLD } from "./_purchase-state";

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
        <Select.Trigger className="rounded-control min-h-12">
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

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between">
        <span className="type-label text-foreground">
          مدل و طرح انتخابی:
          <span className="text-accent ms-1.5 font-semibold">
            {selected.title}
          </span>
        </span>
        <span className="text-muted type-caption">
          {formatNumber(variants.length)} گزینه موجود
        </span>
      </div>
      <RadioGroup
        aria-label="انتخاب مدل"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
        name="variant"
        onChange={onSelect}
        value={selectedId}
      >
        {variants.map((variant) => {
          const inCart = cartQuantities.get(variant.id) ?? 0;

          return (
            <RadioTile
              key={String(variant.id)}
              className={cn(
                "group flex flex-col items-stretch justify-between gap-0 p-3",
                "border-border/70 bg-surface-secondary/40 text-foreground",
                "data-[hovered=true]:not-data-[selected=true]:border-border data-[hovered=true]:not-data-[selected=true]:bg-surface-secondary/80",
                "data-[selected=true]:text-accent data-[selected=true]:shadow-surface data-[selected=true]:ring-accent/20 data-[selected=true]:ring-2",
              )}
              value={String(variant.id)}
            >
              {({ isSelected }) => (
                <>
                  <span className="flex w-full items-center justify-between gap-1.5">
                    <span className="type-label line-clamp-1">
                      {variant.title}
                    </span>
                    <span className="flex shrink-0 items-center gap-1">
                      {inCart > 0 ? (
                        <span className="type-label text-accent bg-accent/15 rounded-full px-1.5 py-0.5">
                          در سبد ({formatNumber(inCart)})
                        </span>
                      ) : null}
                      {isSelected ? (
                        <span className="bg-accent size-2 shrink-0 rounded-full" />
                      ) : null}
                    </span>
                  </span>
                  <span className="type-caption mt-2.5 flex items-center justify-between gap-1">
                    <span className="text-muted group-hover:text-foreground inline-flex items-center gap-0.5">
                      {formatNumber(variant.price)}
                      <TomanIcon className="size-2.5 opacity-60" />
                    </span>
                    <span
                      className={`type-label ${
                        variant.stockQuantity <= LOW_STOCK_THRESHOLD
                          ? "text-warning-soft-foreground"
                          : "text-muted"
                      }`}
                    >
                      {variant.stockQuantity <= LOW_STOCK_THRESHOLD
                        ? `${formatNumber(variant.stockQuantity)} عدد مانده!`
                        : "موجود"}
                    </span>
                  </span>
                </>
              )}
            </RadioTile>
          );
        })}
      </RadioGroup>
    </div>
  );
}
