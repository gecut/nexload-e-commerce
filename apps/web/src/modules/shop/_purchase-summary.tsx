"use client";

import type { ReactNode } from "react";

import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";

import { formatNumber } from "@/shared/lib/format";
import { QuantityStepper } from "@/shared/ui/quantity-stepper";
import { TextButton } from "@/shared/ui/text-button";
import { TomanIcon } from "@/shared/ui/toman-icon";

import type { PurchaseVariant } from "./_purchase-state";

import { LOW_STOCK_THRESHOLD } from "./_purchase-state";

export type PurchaseSummaryProps = {
  /** Rendered between the price row and the quantity row: the tier list. */
  children: ReactNode;
  currentQuantity: number;
  inCartQuantity: number;
  isItemPending: boolean;
  lineTotal: number;
  max: number;
  onOpenCart: () => void;
  onQuantityChange: (next: number) => void;
  onRemove: () => void;
  unitPrice: number;
  variant: PurchaseVariant;
};

/** The unit price and stock, the quantity and line total, and the in-cart banner. */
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
  const remainingStock = Math.max(0, variant.stockQuantity - inCartQuantity);

  return (
    <>
      {/* Price & Stock Status */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-y border-border/70 py-4">
        <div className="grid gap-1">
          <span className="text-muted type-caption">
            {isInCart ? "قیمت واحد اعمال‌شده" : "قیمت هر واحد"}
          </span>
          <div className="flex items-baseline gap-2">
            <p className="type-page-title tracking-tight text-foreground inline-flex items-center gap-1.5">
              <span>{formatNumber(unitPrice)}</span>
              <TomanIcon className="size-4.5 text-muted" />
            </p>
            {unitPrice < variant.price ? (
              <del className="text-muted type-caption">{formatNumber(variant.price)}</del>
            ) : null}
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 type-label ${
            variant.stockQuantity <= LOW_STOCK_THRESHOLD ? "tone-warning border" : "tone-success border"
          }`}
        >
          <span className="size-1.5 rounded-full bg-current motion-safe:animate-pulse" />
          {variant.stockQuantity <= LOW_STOCK_THRESHOLD
            ? `تنها ${formatNumber(variant.stockQuantity)} عدد در انبار باقی مانده`
            : `${formatNumber(variant.stockQuantity)} عدد موجود در انبار`}
        </span>
      </div>

      {children}

      {/* Quantity Control & Total Dock */}
      <div className="flex items-center justify-between gap-4">
        <div className="grid gap-1.5">
          <div className="flex items-center gap-2">
            <span className="text-muted type-label">تعداد سفارش</span>
            {isInCart ? (
              <span className="type-label text-accent bg-accent/15 px-2 py-0.5 rounded-full">
                سینک با سبد خرید
              </span>
            ) : null}
          </div>

          <QuantityStepper
            isDisabled={isInCart && isItemPending}
            label="تعداد سفارش"
            max={max}
            onChange={onQuantityChange}
            onRemove={isInCart ? onRemove : undefined}
            value={currentQuantity}
          />
        </div>

        <div className="grid gap-1 text-end">
          <span className="text-muted type-caption">
            {isInCart ? "مبلغ در سبد خرید" : "مبلغ کل قابل پرداخت"}
          </span>
          <p className="type-page-title text-foreground inline-flex items-center justify-end gap-1.5">
            <span>{formatNumber(lineTotal)}</span>
            <TomanIcon className="size-4.5 text-muted" />
          </p>
        </div>
      </div>

      {/* In-Cart Status Banner */}
      {isInCart ? (
        <div className="flex items-center justify-between gap-3 rounded-card bg-accent/10 border border-accent/25 px-4 py-3 type-body text-foreground">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground type-label">
              <CheckIcon aria-hidden="true" className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold truncate">
                این مدل در سبد خرید شماست ({formatNumber(inCartQuantity)} عدد)
              </p>
              {remainingStock > 0 ? (
                <p className="text-muted type-caption">
                  امکان افزایش تا {formatNumber(remainingStock)} عدد دیگر وجود دارد.
                </p>
              ) : (
                <p className="text-warning-soft-foreground type-label">
                  حداکثر سقف موجودی انبار در سبد قرار گرفته است.
                </p>
              )}
            </div>
          </div>
          <TextButton
            className="type-label text-accent hover:underline shrink-0 cursor-pointer flex items-center gap-1"
            onPress={onOpenCart}
            type="button"
          >
            <span>مشاهده سبد</span>
            <ArrowLeftIcon aria-hidden="true" className="size-4" />
          </TextButton>
        </div>
      ) : null}
    </>
  );
}
