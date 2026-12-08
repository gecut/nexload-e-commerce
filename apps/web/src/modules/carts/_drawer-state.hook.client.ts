"use client";

import { useCallback, useRef } from "react";

import { useOverlay } from "@/shared/ui";

import { resolveCartFocusReturn } from "./focus-return.util";

const cartDrawerOverlay = "cart-drawer";

/** Open state of the cart drawer, kept apart from the cart data. */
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

  const closeCart = useCallback(
    (options?: { isNavigating?: boolean }) => {
      closeOverlay(options);
    },
    [closeOverlay],
  );

  const cartFinalFocus = useCallback(
    (): HTMLElement | true =>
      resolveCartFocusReturn<HTMLElement>(openerRef.current, document),
    [],
  );

  return {
    cartFinalFocus,
    closeCart,
    isOpen: isOverlayOpen(cartDrawerOverlay),
    openCart,
  };
}
