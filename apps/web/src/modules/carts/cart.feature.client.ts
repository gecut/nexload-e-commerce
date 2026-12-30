"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { match } from "ts-pattern";

import { loginRedirect } from "@/shared/lib";
import { browserApi, readableApiError, useAccountGate } from "@/shared/lib/client";

import { type CartDiscount, cartQuoteKey, currentCartDiscount, requestCartDiscount } from "./_discount.service";
import { useCartLines } from "./_lines.feature.client";
import { cartAmounts } from "./_savings.util";
import { cartView } from "./_view.util";
import { useCart } from "./cart.provider.client";
import { discountStep } from "./discount-step.util";

// `payable` holds no cost of sending, so the visitor has to know that it comes.
const shippingNote = "هزینه ارسال در گام بعد، با انتخاب آدرس، حساب می‌شود.";

/** `isEmpty`: the visitor has no cart cookie, so the empty cart is known before any script runs. */
export type CartPageInitial = { isAuthenticated: boolean; isEmpty: boolean };

export type CartPageFeature = ReturnType<typeof useCartPage>;

/** The cart page: the lines, emptying the cart, a discount code and the way to the checkout. */
export function useCartPage(initial: CartPageInitial) {
  const { cart, clearCart, flushPendingUpdates, itemCount, pendingItemIds, refreshCart, status } = useCart();
  const lines = useCartLines();
  const [discount, setDiscount] = useState<CartDiscount | null>(null);
  const [discountCode, setDiscountCode] = useState("");
  const [isDiscountPending, setDiscountPending] = useState(false);
  const lastDiscountRequest = useRef(0);
  const [clearError, setClearError] = useState<string | null>(null);
  const router = useRouter();
  const openAccountGate = useAccountGate();
  const shownDiscount = cart && currentCartDiscount(discount, cartQuoteKey(cart));
  const { action: discountAction, canSubmit: canSubmitDiscount, code: nextDiscountCode } = discountStep(discountCode, shownDiscount?.applied?.code ?? null);

  /** Applies the code in the field, or takes the applied one off. The last request wins, whatever order the answers have. */
  async function submitDiscount() {
    if (!cart || !canSubmitDiscount) return;
    const request = ++lastDiscountRequest.current;

    setDiscountPending(true);
    const answer = await requestCartDiscount(nextDiscountCode, cartQuoteKey(cart), {
      applied: shownDiscount?.applied ?? null,
      flushPendingUpdates,
      quote: (code) => browserApi.cart.quote(code === null ? {} : { discountCode: code }),
      readableError: readableApiError,
    });

    if (request !== lastDiscountRequest.current) return;
    setDiscount(answer);
    setDiscountPending(false);
    // The code was taken off, not merely asked to go. One that was typed meanwhile stays.
    if (nextDiscountCode === null && answer.applied === null) setDiscountCode((now) => (now === discountCode ? "" : now));
  }

  /** True when the cart is empty now. */
  async function clear(): Promise<boolean> {
    return match(await clearCart())
      .with({ ok: true }, () => {
        setClearError(null);

        return true;
      })
      .with({ ok: false }, ({ message }) => {
        setClearError(message);

        return false;
      })
      .exhaustive();
  }

  /** For a press on the link to the checkout: true when the browser may follow the link. */
  function followCheckout(): boolean {
    if (initial.isAuthenticated) {
      void flushPendingUpdates();

      return true;
    }
    // A guest signs in inside the account gate, then goes on to the checkout with the cart flushed.
    openAccountGate({
      onSignedIn: () => {
        void flushPendingUpdates().then(() => router.push("/checkout"));
      },
      reason: "checkout",
    });

    return false;
  }

  return {
    /** The amounts for the cart as it is now, with the discount code that is applied. */
    amounts: cartAmounts(cart ?? { items: [], subtotal: 0 }, shownDiscount?.applied?.discountedSubtotal ?? null),
    cart,
    checkout: {
      follow: followCheckout,
      /** Leads a guest to the sign-in page when no script runs. */
      href: initial.isAuthenticated ? "/checkout" : loginRedirect("/checkout"),
      needsSignIn: !initial.isAuthenticated,
      /** Stands with the way to the checkout. */
      shippingNote,
    },
    clear: {
      dismissError: () => setClearError(null),
      error: clearError,
      isPending: pendingItemIds.has("all"),
      run: clear,
    },
    discount: {
      /** What `apply` does with the text in the field. */
      action: discountAction,
      /** The discount the server quoted for the cart as it is now. */
      applied: shownDiscount?.applied ?? null,
      apply: submitDiscount,
      /** False when there is nothing to apply and nothing to take off. */
      canApply: canSubmitDiscount,
      /** The text in the discount field. */
      code: discountCode,
      /** The answer to the last discount request. */
      feedback: shownDiscount?.feedback ?? null,
      isPending: isDiscountPending,
      setCode: setDiscountCode,
    },
    itemCount,
    lines,
    reload: refreshCart,
    view: status === "idle" && initial.isEmpty ? ("empty" as const) : cartView(status, cart?.items.length ?? 0),
  };
}
