"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { match, P } from "ts-pattern";

import type { Notice } from "@/shared/lib";

import { signedInEvent, signedOutEvent } from "@/shared/lib";
import { browserApi, fetchCurrentUser, readableApiError, useAccountGate } from "@/shared/lib/client";

import type { PurchaseVariant } from "./_purchase-state.util";
import type { StockAlertResult } from "./_stock-alert-store.service";
import type { StockAlerts } from "./_stock-alert.util";

import { createStockAlertStore } from "./_stock-alert-store.service";
import { stockAlertExplanation, stockAlertRefusalText, stockAlertView } from "./_stock-alert.util";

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

export type StockAlertAnswers = {
  /**
   * The page is older than the stock: the variant can be bought now. Once the page shows that, the pressed button goes
   * away, so the look first moves the focus to something that stays, then calls `readStock` of `useProductPurchase`.
   */
  onInStock: () => void;
  /**
   * The shop does not offer the request any more, so `press` has nothing to do from now on. The pressed button goes away
   * with the offer, so the look first moves the focus to something that stays, such as the box with `explanation`.
   */
  onOfferGone: () => void;
};

/**
 * The back-in-stock request of one variant, shared by the page: one press asks for it, the next one cancels it. A guest
 * signs in first. Asking twice is safe: the shop keeps one request. Give the part that uses it the variant as its key, so a
 * message about one variant never stays under another.
 */
export function useStockAlert(variantId: PurchaseVariant["id"], { onInStock, onOfferGone }: StockAlertAnswers) {
  const alerts = useSyncExternalStore(store.subscribe, store.snapshot, () => serverSnapshot);
  const [isChanging, setChanging] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const openAccountGate = useAccountGate();
  const view = stockAlertView(alerts, variantId);

  useEffect(() => store.ensureLoaded(), []);

  /** `success` is for a change that the state of the request does not tell by itself. */
  async function run(change: () => Promise<StockAlertResult>, success: null | string = null) {
    setChanging(true);
    setNotice(null);
    try {
      match(await change())
        .with("saved", () => setNotice(success === null ? null : { text: success, tone: "success" }))
        // Safe to repeat after the sign-in: asking keeps one request, cancelling a missing one is no error.
        .with("signed-out", () => openAccountGate({ onSignedIn: () => void run(change, success), reason: "stock-alert" }))
        .with(P.union("in-stock", "not-offered", "too-many"), (refusal) => {
          // The view tells this one.
          if (refusal === "not-offered") return onOfferGone();
          setNotice({ text: stockAlertRefusalText(refusal), tone: "warning" });
          if (refusal === "in-stock") onInStock();
        })
        .exhaustive();
    } catch (error) {
      setNotice({ text: readableApiError(error), tone: "danger" });
    } finally {
      setChanging(false);
    }
  }

  /** Asks, cancels, or reads the requests again when that failed. */
  function press() {
    match(view)
      .with(P.union("checking", "not-offered"), () => undefined)
      .with("failed", () => void store.reload())
      .with("idle", () => void run(() => store.request(variantId)))
      .with("waiting", () => void run(() => store.cancel(variantId), "درخواست شما لغو شد."))
      .exhaustive();
  }

  return {
    /** What this state promises, and that the request reserves nothing. Show it in every state. */
    explanation: stockAlertExplanation(view),
    isPending: isChanging || view === "checking",
    notice,
    press,
    view,
  };
}
