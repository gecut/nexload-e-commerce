"use client";

import { Button } from "@heroui/react";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import Link from "next/link";

import { formatNumber } from "@/shared/lib/format";
import { QuantityStepper } from "@/shared/ui/quantity-stepper";
import { TomanIcon } from "@/shared/ui/toman-icon";

export type MobilePurchaseBarProps = {
  inCartQuantity: number;
  isItemPending: boolean;
  lineTotal: number;
  max: number;
  onAdd: () => void;
  onQuantityChange: (next: number) => void;
  onRemove: () => void;
  pending: boolean;
  productTitle: string;
};

/** The sticky purchase bar below the large breakpoint. */
export function MobilePurchaseBar({
  inCartQuantity,
  isItemPending,
  lineTotal,
  max,
  onAdd,
  onQuantityChange,
  onRemove,
  pending,
  productTitle,
}: MobilePurchaseBarProps) {
  const isInCart = inCartQuantity > 0;

  return (
    // The arbitrary bottom padding keeps the bar above the device safe area;
    // no token can express env().
    <div className="lg:hidden fixed inset-x-0 bottom-0 z-sticky-bar bg-background/95 border-t border-border/80 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md shadow-raised flex items-center justify-between gap-3">
      <div className="min-w-0">
        <span className="text-muted type-caption block line-clamp-1">
          {productTitle} {isInCart ? `(در سبد: ${formatNumber(inCartQuantity)})` : ""}
        </span>
        <div className="inline-flex items-center gap-1 font-semibold type-body text-foreground">
          <span>{formatNumber(lineTotal)}</span>
          <TomanIcon className="size-3.5 text-muted" />
        </div>
      </div>
      {isInCart ? (
        <div className="flex items-center gap-2">
          <QuantityStepper
            isDisabled={isItemPending}
            label="تعداد در سبد خرید"
            max={max}
            onChange={onQuantityChange}
            onRemove={onRemove}
            value={inCartQuantity}
          />

          <Link
            className="min-h-11 px-4 rounded-control font-semibold shadow-surface bg-accent text-accent-foreground inline-flex items-center justify-center gap-1.5 type-body active:scale-95 transition-transform"
            href="/checkout"
          >
            <BagIcon className="size-4" />
            <span>تسویه</span>
          </Link>
        </div>
      ) : (
        <Button
          className="min-h-11 px-5 rounded-control font-semibold shadow-surface"
          isPending={pending}
          onPress={onAdd}
          variant="primary"
        >
          <BagIcon className="size-4.5" />
          افزودن به سبد
        </Button>
      )}
    </div>
  );
}
