"use client";

import { Button } from "@heroui/react";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";

import { cartFocusReturnProps } from "@/modules/cart";
import { formatNumber } from "@/shared/lib/format";
import { LinkButton } from "@/shared/ui/link-button";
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
    // purchase-bar-safe-padding keeps the bar above the device safe area
    // (see globals.css). The data attribute lets globals.css reserve
    // the bar's height after the footer.
    <div data-mobile-purchase-bar="" className="z-sticky-bar bg-background/95 border-border/80 shadow-raised fixed inset-x-0 bottom-0 flex items-center justify-between gap-3 border-t px-4 pt-3 purchase-bar-safe-padding backdrop-blur-md lg:hidden">
      <div className="min-w-0">
        <span className="text-muted type-caption line-clamp-1 block">
          {productTitle}{" "}
          {isInCart ? `(در سبد: ${formatNumber(inCartQuantity)})` : ""}
        </span>
        <div className="type-body text-foreground inline-flex items-center gap-1 font-semibold">
          <span>{formatNumber(lineTotal)}</span>
          <TomanIcon className="text-muted size-3.5" />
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

          <LinkButton
            className="rounded-control type-body shadow-surface min-h-11 gap-1.5 px-4 font-semibold"
            {...cartFocusReturnProps("replacement")}
            href="/checkout"
          >
            <BagIcon aria-hidden="true" className="size-4" />
            <span>تسویه</span>
          </LinkButton>
        </div>
      ) : (
        <Button
          className="rounded-control shadow-surface min-h-11 px-5 font-semibold"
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
