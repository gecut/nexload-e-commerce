"use client";

import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";

import { formatNumber } from "@/shared/lib";
import { LinkButton, TomanIcon } from "@/shared/ui";

export type CartCheckoutBarProps = {
  checkoutHref: string;
  flushPendingUpdates?: () => Promise<void>;
  /** A guest's checkout press: opens the account gate instead of following the sign-in href. */
  onSignInCheckout?: () => void;
  payable: number;
};

/**
 * The cart's sticky bar below the large breakpoint: the payable amount and the way on, so the
 * action stays in reach while the visitor scrolls the lines. The same layer as the product page bar.
 */
export function CartCheckoutBar({
  checkoutHref,
  flushPendingUpdates,
  onSignInCheckout,
  payable,
}: CartCheckoutBarProps) {
  return (
    // purchase-bar-safe-padding clears the device safe area; the data attribute lets globals.css
    // reserve the bar's height after the footer.
    // flat-exception: floating layer. The bar floats over the page, so it takes shadow-overlay and no edge line.
    <div
      className="z-sticky-bar bg-background/95 shadow-overlay purchase-bar-safe-padding fixed inset-x-0 bottom-0 flex items-center justify-between gap-3 px-6 pt-3 backdrop-blur-md lg:hidden"
      data-mobile-purchase-bar=""
    >
      <div className="min-w-0">
        <span className="text-muted type-caption block">مبلغ قابل پرداخت</span>
        <span className="type-body text-foreground inline-flex items-center gap-1 font-semibold tabular-nums">
          {formatNumber(payable)}
          <TomanIcon aria-label="تومان" className="text-muted size-3.5" />
        </span>
      </div>
      <LinkButton
        className="type-body rounded-soft min-h-11 shrink-0 gap-1.5 px-5 font-semibold"
        href={checkoutHref}
        onClick={async (event) => {
          if (onSignInCheckout && checkoutHref.startsWith("/auth")) {
            event.preventDefault();
            onSignInCheckout();

            return;
          }
          if (flushPendingUpdates) await flushPendingUpdates();
        }}
      >
        <span>ادامه خرید</span>
        <ArrowLeft aria-hidden="true" className="size-4" />
      </LinkButton>
    </div>
  );
}
