"use client";

import type { CartData } from "./_state.types";

import { useCartSeed } from "./seed.feature.client";

export type CartSeedProps = {
  /** The cart the server loaded, or `null` when loading it failed. */
  cart: CartData | null;
};

/** Hands the cart that the server of the cart page loaded to `CartProvider`. It draws nothing. */
export function CartSeed({ cart }: CartSeedProps) {
  useCartSeed(cart);

  return null;
}
