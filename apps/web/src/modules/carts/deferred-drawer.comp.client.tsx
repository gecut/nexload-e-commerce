"use client";

import { LatePart } from "@/shared/ui";

import { useCartDrawerState } from "./_drawer-state.hook.client";

const loadCartDrawer = () => import("./drawer.comp.client").then((module) => module.CartDrawer);

/** The cart drawer, loaded after the page or with the first opening. */
export function DeferredCartDrawer() {
  const { closeCart, finalFocus, isOpen } = useCartDrawerState();

  return (
    <LatePart isOpen={isOpen} load={loadCartDrawer} onUnavailable={closeCart}>
      {(CartDrawer) => <CartDrawer closeCart={closeCart} finalFocus={finalFocus} isOpen={isOpen} />}
    </LatePart>
  );
}
