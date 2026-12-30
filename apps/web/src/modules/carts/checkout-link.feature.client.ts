"use client";

import { useRouter } from "next/navigation";

import { useAccountGate, visitorHint } from "@/shared/lib/client";

import { useCart } from "./cart.provider.client";

/** The click on the link, as the browser tells it. */
export type CartCheckoutPress = {
  altKey: boolean;
  button: number;
  ctrlKey: boolean;
  metaKey: boolean;
  preventDefault: () => void;
  shiftKey: boolean;
};

export type CartCheckoutLink = {
  href: string;
  /**
   * Goes to the checkout. Give it the click of a link: a click for a new tab or window then stays with the browser, whose
   * request the proxy sends to sign-in. A button gives nothing.
   */
  run: (press?: CartCheckoutPress) => void;
};

const opensElsewhere = ({ altKey, button, ctrlKey, metaKey, shiftKey }: CartCheckoutPress) =>
  altKey || ctrlKey || metaKey || shiftKey || button !== 0;

/**
 * The way to the checkout from outside the cart. A member goes on with the cart flushed; a guest meets the account gate
 * and goes on once signed in there.
 */
export function useCartCheckoutLink(): CartCheckoutLink {
  const router = useRouter();
  const openAccountGate = useAccountGate();
  const { flushPendingUpdates } = useCart();

  async function goToCheckout() {
    await flushPendingUpdates();
    // The checkout checks the session itself, so the press waits only for the cart.
    if (visitorHint(document.cookie).session) router.push("/checkout");
    else openAccountGate({ onSignedIn: () => router.push("/checkout"), reason: "checkout" });
  }

  function run(press?: CartCheckoutPress) {
    if (press && opensElsewhere(press)) return;
    press?.preventDefault();
    void goToCheckout();
  }

  return { href: "/checkout", run };
}
