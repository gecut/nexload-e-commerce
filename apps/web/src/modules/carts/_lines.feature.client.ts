"use client";

import { useCartRowErrors } from "./_row-errors.feature.client";
import { useCart } from "./cart.provider.client";

/** The lines of the cart, each with its changes, whether one is on its way, and why the last one failed. */
export function useCartLines() {
  const { cart, pendingItemIds, removeItem, updateQuantity } = useCart();
  const rows = useCartRowErrors();

  return (cart?.items ?? []).map((item) => ({
    error: rows.errorOf(item.id),
    isPending: pendingItemIds.has(item.variant.id) || pendingItemIds.has(item.id),
    item,
    remove: () => void rows.track(item.id, removeItem(item.id, item.variant.id)),
    setQuantity: (next: number) => void rows.track(item.id, updateQuantity(item.variant.id, next, item.id)),
  }));
}
