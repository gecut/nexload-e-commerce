"use client";

import { useEffect, useSyncExternalStore } from "react";

import { signedInEvent, signedOutEvent } from "@/shared/lib";
import { browserApi, fetchCurrentUser } from "@/shared/lib/client";

import type { PurchaseVariant } from "./_purchase-state.util";
import type { StockAlerts } from "./_stock-alert.util";

import { createStockAlertStore } from "./_stock-alert-store.service";
import { stockAlertView } from "./_stock-alert.util";

const store = createStockAlertStore({
  create: (input) => browserApi.stockAlerts.create(input),
  currentUser: fetchCurrentUser,
  list: () => browserApi.stockAlerts.list({}),
  remove: (input) => browserApi.stockAlerts.remove(input),
});

const serverSnapshot: StockAlerts = { kind: "loading" };

if (typeof window !== "undefined") {
  window.addEventListener(signedOutEvent, store.signedOut);
  window.addEventListener(signedInEvent, store.signedIn);
}

/** The back-in-stock request of one variant, shared by the page. Asking twice is safe: the shop keeps one request. */
export function useStockAlert(variantId: PurchaseVariant["id"]) {
  const alerts = useSyncExternalStore(store.subscribe, store.snapshot, () => serverSnapshot);

  useEffect(() => store.ensureLoaded(), []);

  return {
    cancel: () => store.cancel(variantId),
    reload: store.reload,
    request: () => store.request(variantId),
    view: stockAlertView(alerts, variantId),
  };
}
