"use client";

import { useEffect } from "react";

import { browserApi, track } from "@/shared/lib/client";

import { countPurchase, isPurchaseCounted } from "./_counted-purchases.util";
import { reportPurchase } from "./_purchase-report.service";

/** Waits `delayMs`; answers false at once when `signal` aborts. */
function pause(delayMs: number, signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve(false);

      return;
    }
    const timer = setTimeout(() => resolve(true), delayMs);

    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      resolve(false);
    }, { once: true });
  });
}

/** Counts the purchase of a paid order for the statistics. It draws nothing. */
export function PurchaseEvent({ orderId }: { orderId: number }) {
  useEffect(() => {
    const visit = new AbortController();

    void reportPurchase(orderId, {
      count: (id) => countPurchase(id),
      isCounted: (id) => isPurchaseCounted(id),
      pause: (delayMs) => pause(delayMs, visit.signal),
      readOrder: (id) => browserApi.orders.detail({ orderId: id }),
      track,
    });

    return () => visit.abort();
  }, [orderId]);

  return null;
}
