"use client";

import { Button } from "@heroui/react";
import { Bell, BellOff } from "@solar-icons/react-perf/category/notifications/Linear";
import { useRef } from "react";
import { match, P } from "ts-pattern";

import { StatusMessage, StatusRegion } from "@/shared/ui";

import type { PurchaseVariant } from "./_purchase-state.util";
import type { StockAlertView } from "./_stock-alert.util";

import { useStockAlert } from "./stock-alert.feature.client";

export type StockAlertProps = {
  /** The page is older than the stock: the variant can be bought now. */
  onInStock: () => void;
  variantId: PurchaseVariant["id"];
};

/** What the button does. */
function actionLabel(view: Exclude<StockAlertView, "not-offered">): string {
  return match(view)
    .with(P.union("checking", "idle"), () => "موجود شد خبرم کن")
    .with("failed", () => "تلاش دوباره")
    .with("waiting", () => "دیگر خبرم نکن")
    .exhaustive();
}

/**
 * «موجود شد خبرم کن» for a sold-out variant: asks and cancels in place, and a guest signs in inside the account gate
 * first. One button carries every state, so the keyboard focus stays on it, and the text under it keeps one box, so
 * nothing jumps when the state arrives.
 */
export function StockAlert({ onInStock, variantId }: StockAlertProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const { explanation, isPending, notice, press, view } = useStockAlert(variantId, {
    onInStock,
    // The button goes away with the offer, so the focus moves to the box that says why.
    onOfferGone: () => boxRef.current?.focus(),
  });

  return (
    <div ref={boxRef} className="grid gap-3 outline-none" tabIndex={-1}>
      {view === "not-offered" ? (
        <StatusMessage tone="warning">{explanation}</StatusMessage>
      ) : (
        <>
          <Button
            aria-describedby="stock-alert-text"
            className="min-h-control-lg rounded-soft type-body w-full cursor-pointer gap-2.5 font-semibold"
            isPending={isPending}
            onPress={press}
            variant={view === "waiting" ? "secondary" : "primary"}
          >
            {view === "waiting" ? (
              <BellOff aria-hidden="true" className="size-5 shrink-0" />
            ) : (
              <Bell aria-hidden="true" className="size-5 shrink-0" />
            )}
            {actionLabel(view)}
          </Button>
          <p
            aria-live="polite"
            className={`type-caption rounded-soft px-3 py-2 ${view === "waiting" ? "tone-success" : "bg-surface text-muted"}`}
            id="stock-alert-text"
          >
            {explanation}
          </p>
        </>
      )}
      <StatusRegion message={notice} />
    </div>
  );
}
