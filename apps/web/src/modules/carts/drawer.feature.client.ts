"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { fetchCurrentUser, isSignedOutError, useAccountGate, useSessionChange } from "@/shared/lib/client";

import { useCartLines } from "./_lines.feature.client";
import { cartView } from "./_view.util";
import { useCart } from "./cart.provider.client";

type CartDrawerInput = {
  isOpen: boolean;
  /** Closes the drawer on the way to the checkout, before the next page or the question to sign in. */
  onLeave: () => void;
};

/** Null when the question failed: a lost connection makes no guest of a member. */
async function isMember(): Promise<boolean | null> {
  try {
    await fetchCurrentUser();

    return true;
  } catch (error) {
    return isSignedOutError(error) ? false : null;
  }
}

/** The cart beside every page: its lines and the way to the checkout. */
export function useCartDrawer({ isOpen, onLeave }: CartDrawerInput) {
  const { cart, flushPendingUpdates, itemCount, refreshCart, status } = useCart();
  const lines = useCartLines();
  const router = useRouter();
  const openAccountGate = useAccountGate();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [sessionChanges, countSessionChange] = useState(0);

  // Somebody signed in or out, here or in another tab: what was known is about the visitor before.
  useSessionChange(useCallback(() => {
    setIsAuthenticated(null);
    countSessionChange((count) => count + 1);
  }, []));

  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    void isMember().then((answer) => {
      if (active) setIsAuthenticated(answer);
    });

    return () => {
      active = false;
    };
  }, [isOpen, sessionChanges]);

  async function goToCheckout() {
    await flushPendingUpdates();
    onLeave();
    // Still unknown after a second question: the page of the checkout checks the session on the server.
    if ((isAuthenticated ?? (await isMember())) !== false) {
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
