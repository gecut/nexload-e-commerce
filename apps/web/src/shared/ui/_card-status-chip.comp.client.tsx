"use client";

import { formatNumber } from "@/shared/lib";
import { type PricedCard, useCardPrices } from "@/shared/lib/client";

import { cardDiscount } from "./_card-price.util";

const chipClass = "type-label rounded-soft-sm absolute bottom-2 inset-s-2 z-10 px-2.5 py-0.5";

/**
 * What the photo says about buying now: «ناموجود», or the discount of a running sale in the event colour. It lies over
 * the photo, so a sale that starts or ends moves nothing.
 */
export function CardStatusChip({ inStock, priceChange, prices }: PricedCard & { inStock: boolean }) {
  const discount = cardDiscount(useCardPrices({ priceChange, prices }));

  if (!inStock) return <span className={`${chipClass} bg-surface text-foreground`}>ناموجود</span>;
  if (discount === null) return null;

  return (
    <span className={`${chipClass} tone-event font-semibold`}>
      {discount.isUpTo ? "تا " : ""}
      {formatNumber(discount.percent)}٪ تخفیف
    </span>
  );
}
