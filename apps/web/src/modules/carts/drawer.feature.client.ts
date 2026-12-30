"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { fetchCurrentUser, useAccountGate } from "@/shared/lib/client";

import { useCartLines } from "./_lines.feature.client";
import { cartView } from "./_view.util";
import { useCart } from "./cart.provider.client";

type CartDrawerInput = {
  isOpen: boolean;
  /** Closes the drawer on the way to the checkout, before the next page or the question to sign in. */
  onLeave: () => void;
};

/** The cart beside every page: its lines and the way to the checkout. */
export function useCartDrawer({ isOpen, onLeave }: CartDrawerInput) {
  const { cart, flushPendingUpdates, itemCount, refreshCart, status } = useCart();
  const lines = useCartLines();
  const router = useRouter();
  const openAccountGate = useAccountGate();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    fetchCurrentUser()
      .then(() => {
        if (active) setIsAuthenticated(true);
      })
      .catch(() => {
        if (active) setIsAuthenticated(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  async function goToCheckout() {
    await flushPendingUpdates();
    onLeave();
    let authed = isAuthenticated;

    if (authed === null) {
      try {
        await fetchCurrentUser();
        authed = true;
      } catch {
        authed = false;
      }
    }
    if (authed) {
      router.push("/checkout");

      return;
    }
    // The drawer is already closed, so the gate never stacks on it; sign-in there leads on to the checkout.
    openAccountGate({ onSignedIn: () => router.push("/checkout"), reason: "checkout" });
  }

  return {
    checkout: {
      /** Known to be a guest; false while the answer is on its way. */
      isGuest: isAuthenticated === false,
      run: goToCheckout,
    },
    itemCount,
    lines,
    reload: refreshCart,
    subtotal: cart?.subtotal ?? 0,
    view: cartView(status, cart?.items.length ?? 0),
  };
}
