"use client";

import { ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { SelectionIndicator } from "react-aria-components";

import { formatNumber } from "@/shared/lib";

import type { PriceStop } from "./_purchase-state.util";

export type TierRulerProps = {
  max: number;
  onQuantityChange: (quantity: number) => void;
  quantity: number;
  /** From `priceStops`: one piece first, then every quantity with a lower price. */
  stops: readonly PriceStop[];
};

/**
 * The variant's quantity tiers on the same segmented ruler the shop uses (`.quantity-ruler` in
 * globals.css): one stop per lower price, a running sale included. The stop of the current quantity is selected;
 * pressing a stop sets the quantity to its minimum, capped by the stock. With no stock the prices stay to
 * read and no stop can be pressed.
 */
export function TierRuler({ max, onQuantityChange, quantity, stops }: TierRulerProps) {
  if (stops.length < 2) return null;
  const current = stops.findLast((stop) => stop.minimumQuantity <= quantity)?.minimumQuantity ?? 1;

  return (
    <div className="grid gap-2">
      <p className="text-muted type-caption" id="tier-ruler-label">
        قیمت هر عدد بر اساس تعداد خرید
      </p>
      <ToggleButtonGroup
        aria-labelledby="tier-ruler-label"
        className="quantity-ruler"
        disallowEmptySelection
        fullWidth
        onSelectionChange={(keys) => {
          const [key] = keys;

          if (key !== undefined) onQuantityChange(Math.min(max, Number(key)));
        }}
        selectedKeys={[String(current)]}
        selectionMode="single"
      >
        {stops.map((stop) => {
          const isReachable = stop.minimumQuantity <= max;

          return (
            <ToggleButton
              key={stop.minimumQuantity}
              aria-label={
                stop.minimumQuantity === 1
                  ? `خرید تکی، هر عدد ${formatNumber(stop.unitPrice)} تومان`
                  : `خرید ${formatNumber(stop.minimumQuantity)} عدد به بالا، هر عدد ${formatNumber(stop.unitPrice)} تومان`
              }
              id={String(stop.minimumQuantity)}
              isDisabled={!isReachable}
            >
              <SelectionIndicator className="quantity-ruler__indicator" />
              <span className="type-body font-semibold tabular-nums">
                {stop.minimumQuantity === 1 ? "تکی" : `${formatNumber(stop.minimumQuantity)}+`}
              </span>
              <span className="type-label tabular-nums">{formatNumber(stop.unitPrice)}</span>
            </ToggleButton>
          );
        })}
      </ToggleButtonGroup>
    </div>
  );
}
