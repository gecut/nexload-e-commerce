"use client";

import type { ReactNode } from "react";

import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";

import { formatNumber } from "@/shared/lib";
import { QuantityStepper, TextButton, TomanIcon } from "@/shared/ui";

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
};

/**
 * The line total, the in-cart note, then the quantity stepper with the command row beside it.
 * The total shows from two units on: at one unit it equals the price above.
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
}: PurchaseSummaryProps) {
  const isInCart = inCartQuantity > 0;

  return (
    <div className="grid gap-3">
      {currentQuantity > 1 ? (
        <p className="type-body text-muted flex items-center gap-1.5">
          جمع {formatNumber(currentQuantity)} عدد:
          <span className="text-foreground inline-flex items-center gap-1 font-semibold tabular-nums">
            {formatNumber(lineTotal)}
            <TomanIcon aria-label="تومان" className="text-muted size-4" />
          </span>
        </p>
      ) : null}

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
