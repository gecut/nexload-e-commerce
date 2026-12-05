"use client";

import { useCallback } from "react";

import { useOverlay } from "@/shared/ui/overlay";

const cartDrawerOverlay = "cart-drawer";

/** Open state of the cart drawer, kept apart from the cart data. */
export function useCartDrawerState() {
  const { closeOverlay, isOpen: isOverlayOpen, openOverlay } = useOverlay();

  const openCart = useCallback(() => {
    openOverlay(cartDrawerOverlay);
  }, [openOverlay]);

  const closeCart = useCallback((options?: { isNavigating?: boolean }) => {
    closeOverlay(options);
  }, [closeOverlay]);

  return { closeCart, isOpen: isOverlayOpen(cartDrawerOverlay), openCart };
}
