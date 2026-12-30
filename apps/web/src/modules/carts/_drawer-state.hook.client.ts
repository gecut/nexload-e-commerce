"use client";

import { useCallback, useRef } from "react";

import { useOverlay } from "@/shared/ui";

import { useCartOpener } from "./cart.provider.client";
import { resolveCartFocusReturn } from "./focus-return.util";

const cartDrawerOverlay = "cart-drawer";

/** Open state of the cart drawer, kept apart from the cart data. It is the answer of this look to `openCart` of `useCart`. */
export function useCartDrawerState() {
  const { closeOverlay, isOpen: isOverlayOpen, openOverlay } = useOverlay();
  // The element focused when the drawer opened: the drawer returns focus to
  // it, or to its replacement when it unmounted meanwhile.
  const openerRef = useRef<HTMLElement | null>(null);

  const openCart = useCallback(() => {
    const active = document.activeElement;

    openerRef.current = active instanceof HTMLElement ? active : null;
    openOverlay(cartDrawerOverlay);
  }, [openOverlay]);

  useCartOpener(openCart);

  const closeCart = useCallback(
    (options?: { isNavigating?: boolean }) => {
      closeOverlay(options);
    },
    [closeOverlay],
  );

  /** The drawer's `finalFocus`: the opener, or its replacement once it unmounted. */
  const finalFocus = useCallback(
    (): HTMLElement | true =>
      resolveCartFocusReturn<HTMLElement>(openerRef.current, document),
    [],
  );

  return {
    closeCart,
    finalFocus,
    isOpen: isOverlayOpen(cartDrawerOverlay),
  };
}
