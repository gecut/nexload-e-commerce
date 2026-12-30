"use client";

import { usePurchaseEvent } from "./purchase-event.feature.client";

/** Counts the purchase of a paid order for the statistics. It draws nothing. */
export function PurchaseEvent({ orderId }: { orderId: number }) {
  usePurchaseEvent(orderId);

  return null;
}
