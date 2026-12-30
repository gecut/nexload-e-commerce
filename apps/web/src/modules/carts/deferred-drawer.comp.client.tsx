"use client";

import { LatePart } from "@/shared/ui";

import { useCart } from "./cart.provider.client";

const loadCartDrawer = () => import("./drawer.comp.client").then((module) => module.CartDrawer);

/** The cart drawer, loaded after the page or with the first opening. */
export function DeferredCartDrawer() {
  const { closeCart, isOpen } = useCart();

  return (
    <LatePart isOpen={isOpen} load={loadCartDrawer} onUnavailable={closeCart}>
      {(CartDrawer) => <CartDrawer />}
    </LatePart>
  );
}
