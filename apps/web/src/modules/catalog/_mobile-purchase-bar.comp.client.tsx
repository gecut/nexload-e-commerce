"use client";

import { Button } from "@heroui/react";
import { Bag } from "@solar-icons/react-perf/category/shopping/Linear";

import { cartFocusReturnProps } from "@/modules/carts";
import { formatNumber } from "@/shared/lib";
import { LinkButton, QuantityStepper, TomanIcon } from "@/shared/ui";

import type { ProductPurchase } from "./product-purchase.feature.client";

export type MobilePurchaseBarProps = {
  checkout: ProductPurchase["checkout"];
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
  checkout,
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
    // flat-exception: floating layer. The bar floats over the page, so it takes shadow-overlay and no edge line.
    <div
      data-mobile-purchase-bar=""
      className="z-sticky-bar bg-background/95 shadow-overlay purchase-bar-safe-padding fixed inset-x-0 bottom-0 flex items-center justify-between gap-3 px-6 pt-3 max-[23rem]:px-5 backdrop-blur-md lg:hidden"
    >
      <div className="min-w-0 flex-1">
        <span className="text-muted type-caption block truncate">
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
          {/* The total keeps its room: a narrow phone drops the icon of the link, and the narrowest one this stepper,
              whose work the stepper of the page does too. */}
          <div className="max-[22.5rem]:hidden">
            <QuantityStepper
              isDisabled={isItemPending}
              label="تعداد در سبد خرید"
              max={max}
              onChange={onQuantityChange}
              onRemove={onRemove}
              value={inCartQuantity}
            />
          </div>

          <LinkButton
            className="type-body rounded-soft min-h-11 gap-1.5 px-4 font-semibold"
            href={checkout.href}
            onClick={checkout.run}
            {...cartFocusReturnProps("replacement")}
          >
            <Bag aria-hidden="true" className="size-4 max-[25rem]:hidden" />
            <span>تسویه</span>
          </LinkButton>
        </div>
      ) : (
        <Button
          className="rounded-soft min-h-11 px-5 font-semibold"
          isPending={pending}
          onPress={onAdd}
          variant="primary"
        >
          <Bag className="size-4.5" />
          افزودن به سبد
        </Button>
      )}
    </div>
  );
}
