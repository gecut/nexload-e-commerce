"use client";

import { useLayoutEffect, useRef } from "react";

import { type CartData, useCartSeed } from "./cart.provider.client";

export type CartSeedProps = {
  /** The cart the server loaded, or `null` when loading it failed. */
  cart: CartData | null;
};

/**
 * Hands the cart that the server of the cart page loaded to `CartProvider`, once per mount. A layout effect commits the
 * seed before the browser paints, so a client-side mount never shows the idle skeleton.
 */
export function CartSeed({ cart }: CartSeedProps) {
  const seed = useCartSeed();
  const seededRef = useRef(false);

  useLayoutEffect(() => {
    if (seededRef.current) return;
    seededRef.current = true;
    seed(cart);
  }, [cart, seed]);

  return null;
}
