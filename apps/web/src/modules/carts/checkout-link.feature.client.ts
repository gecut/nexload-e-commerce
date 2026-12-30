"use client";

import { useRouter } from "next/navigation";

import { useAccountGate, visitorHint } from "@/shared/lib/client";

import { useCart } from "./cart.provider.client";

/**
 * The way to the checkout from outside the cart. A member goes on with the cart flushed; a guest meets the account gate
 * and goes on once signed in there.
 */
export function useCartCheckoutLink() {
  const router = useRouter();
  const openAccountGate = useAccountGate();
  const { flushPendingUpdates } = useCart();

  async function goToCheckout() {
    await flushPendingUpdates();
    // The checkout checks the session itself, so the press waits only for the cart.
    if (visitorHint(document.cookie).session) router.push("/checkout");
    else openAccountGate({ onSignedIn: () => router.push("/checkout"), reason: "checkout" });
  }

  return { goToCheckout };
}
