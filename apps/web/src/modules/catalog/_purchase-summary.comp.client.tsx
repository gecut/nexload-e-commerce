"use client";

import type { ReactNode } from "react";

import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";

import { formatNumber } from "@/shared/lib";
import { QuantityStepper, TextButton, TomanIcon } from "@/shared/ui";

import type { PurchaseVariant } from "./_purchase-state.util";

import { LOW_STOCK_THRESHOLD } from "./_purchase-state.util";

export type PurchaseSummaryProps = {
  /** The command row, set beside the stepper from the small breakpoint on. */
  children: ReactNode;
  currentQuantity: number;
  inCartQuantity: number;
  isItemPending: boolean;
  lineTotal: number;
  max: number;
  onOpenCart: () => void;
  onQuantityChange: (next: number) => void;
  onRemove: () => void;
  /** The price of one unit at the current quantity. */
  unitPrice: number;
  variant: PurchaseVariant;
};

/**
 * The last step of the product page (owner decision 2026-12-08): the unit price and the total read
 * together in one block, then the quantity stepper with the command row beside it. The unit price
 * shows the base price it beats and the stock; each number is keyed by its value so a change fades
 * in instead of snapping (`.price-swap` in globals.css).
 */
export function PurchaseSummary({
  children,
  currentQuantity,
  inCartQuantity,
  isItemPending,
  lineTotal,
  max,
  onOpenCart,
  onQuantityChange,
  onRemove,
  unitPrice,
  variant,
}: PurchaseSummaryProps) {
  const isInCart = inCartQuantity > 0;
  const savingPercent =
    variant.price > 0 ? Math.round(((variant.price - unitPrice) * 100) / variant.price) : 0;
  const isLowStock = variant.stockQuantity <= LOW_STOCK_THRESHOLD;

  return (
    <div className="grid gap-4">
      {/* One white block with two figures: what one costs, and what the chosen count costs. */}
      <dl className="bg-surface rounded-card grid grid-cols-2 gap-4 p-4">
        <div className="grid content-start gap-1">
          <dt className="text-muted type-caption">قیمت هر عدد</dt>
          <dd className="text-foreground flex items-baseline gap-1">
            <span key={unitPrice} className="price-swap type-section-title font-semibold tabular-nums">
              {formatNumber(unitPrice)}
            </span>
            <TomanIcon aria-label="تومان" className="text-muted size-4 self-center" />
          </dd>
          {savingPercent > 0 ? (
            <dd className="type-caption inline-flex items-center gap-2">
              <del className="text-muted tabular-nums">{formatNumber(variant.price)}</del>
              <span className="text-accent font-semibold">{formatNumber(savingPercent)}٪ کمتر</span>
            </dd>
          ) : null}
        </div>
        <div className="grid content-start gap-1 text-end">
          <dt className="text-muted type-caption">
            جمع {formatNumber(currentQuantity)} عدد
          </dt>
          <dd className="text-accent flex items-baseline justify-end gap-1">
            <span key={lineTotal} className="price-swap type-section-title font-semibold tabular-nums">
              {formatNumber(lineTotal)}
            </span>
            <TomanIcon aria-label="تومان" className="size-4 self-center" />
          </dd>
          {/* The event colour marks the one moment that asks for a quick decision: little stock left. */}
          <dd
            className={`type-caption ${isLowStock ? "text-event-soft-foreground font-semibold" : "text-muted"}`}
          >
            {isLowStock
              ? `فقط ${formatNumber(variant.stockQuantity)} عدد باقی مانده`
              : `${formatNumber(variant.stockQuantity)} عدد موجود`}
          </dd>
        </div>
      </dl>

      {isInCart ? (
        <p className="bg-accent/10 type-caption text-foreground rounded-soft flex items-center justify-between gap-3 px-3 py-2">
          <span>
            {formatNumber(inCartQuantity)} عدد از این مدل در سبد شماست
          </span>
          <TextButton
            className="text-accent inline-flex shrink-0 cursor-pointer items-center gap-1 font-semibold"
            onPress={onOpenCart}
            type="button"
          >
            مشاهده سبد
            <ArrowLeft aria-hidden="true" className="size-4" />
          </TextButton>
        </p>
      ) : null}

      <div className="flex flex-col items-start gap-3 sm:flex-row sm:gap-2">
        <QuantityStepper
          isDisabled={isInCart && isItemPending}
          label={isInCart ? "تعداد در سبد خرید" : "تعداد"}
          max={max}
          onChange={onQuantityChange}
          onRemove={isInCart ? onRemove : undefined}
          value={currentQuantity}
        />
        <div className="w-full min-w-0 sm:flex-1">{children}</div>
      </div>
    </div>
  );
}
