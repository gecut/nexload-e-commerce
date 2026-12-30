"use client";

import { lineDiscountText } from "./_line-discount.util";
import { nextTierHint } from "./_next-tier.util";
import { useCartRowErrors } from "./_row-errors.feature.client";
import { useCart } from "./cart.provider.client";

export type CartLine = ReturnType<typeof useCartLines>[number];

/** The lines of the cart, each with its changes, whether one is on its way, and why the last one failed. */
export function useCartLines() {
  const { cart, pendingItemIds, removeItem, updateQuantity } = useCart();
  const rows = useCartRowErrors();

  return (cart?.items ?? []).map((item) => ({
    /** Why one unit costs less than its normal price, in words; else null. */
    discountText: lineDiscountText(item),
    error: rows.errorOf(item.id),
    isPending: pendingItemIds.has(item.variant.id) || pendingItemIds.has(item.id),
    item,
    /** The next quantity price; `setQuantity(nextTier.targetQuantity)` reaches it. Null when there is none ahead. */
    nextTier: nextTierHint(item),
    /** The normal price of one unit, to strike through; null while the line costs it. */
    normalUnitPrice: item.unitPrice < item.baseUnitPrice ? item.baseUnitPrice : null,
    remove: () => void rows.track(item.id, removeItem(item.id, item.variant.id)),
    setQuantity: (next: number) => void rows.track(item.id, updateQuantity(item.variant.id, next, item.id)),
  }));
}
