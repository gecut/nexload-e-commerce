"use client";

import { formatNumber } from "@/shared/lib";
import { TomanIcon } from "@/shared/ui";

import type { PurchaseVariant } from "./_purchase-state.util";

import { LOW_STOCK_THRESHOLD } from "./_purchase-state.util";

export type PriceBlockProps = {
  unitPrice: number;
  variant: PurchaseVariant;
};

/**
 * The price of one unit at the chosen quantity, the base price it beats, and the stock. The number
 * is keyed by its value so a new price fades in instead of snapping (`.price-swap` in globals.css).
 */
export function PriceBlock({ unitPrice, variant }: PriceBlockProps) {
  const hasTiers = variant.pricingTiers.length > 0;
  const savingPercent =
    variant.price > 0 ? Math.round(((variant.price - unitPrice) * 100) / variant.price) : 0;
  const isLowStock = variant.stockQuantity <= LOW_STOCK_THRESHOLD;

  return (
    <div className="grid gap-1.5">
      <p className="text-foreground flex items-baseline gap-1.5">
        <span key={unitPrice} className="price-swap type-page-title tabular-nums">
          {formatNumber(unitPrice)}
        </span>
        <TomanIcon aria-label="تومان" className="text-muted size-5 self-center" />
        {hasTiers ? <span className="text-muted type-caption">هر عدد</span> : null}
      </p>

      <p className="type-caption flex flex-wrap items-center gap-x-3 gap-y-1">
        {savingPercent > 0 ? (
          <span className="inline-flex items-center gap-2">
            <del className="text-muted tabular-nums">{formatNumber(variant.price)}</del>
            <span className="text-accent font-semibold">
              {formatNumber(savingPercent)}٪ کمتر
            </span>
          </span>
        ) : null}
        {/* The event colour marks the one moment that asks for a quick decision: little stock left. */}
        <span className={isLowStock ? "text-event-soft-foreground font-semibold" : "text-muted"}>
          {isLowStock
            ? `فقط ${formatNumber(variant.stockQuantity)} عدد باقی مانده`
            : `${formatNumber(variant.stockQuantity)} عدد موجود`}
        </span>
      </p>
    </div>
  );
}
