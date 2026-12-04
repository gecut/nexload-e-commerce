"use client";

import { useEffect, useRef } from "react";

import { type CartData, useCartSeed } from "./cart-provider";

export type CartSeedProps = {
  /** The cart the server loaded, or `null` when loading it failed. */
  cart: CartData | null;
};

/** Hands the server-loaded cart to `CartProvider` once per mount. */
export function CartSeed({ cart }: CartSeedProps) {
  const seed = useCartSeed();
  const seededRef = useRef(false);

  useEffect(() => {
    if (seededRef.current) return;
    seededRef.current = true;
    seed(cart);
  }, [cart, seed]);

  return null;
}
