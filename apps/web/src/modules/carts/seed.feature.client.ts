"use client";

import { useLayoutEffect, useRef } from "react";

import type { CartData } from "./_state.types";

import { useCartSeeder } from "./cart.provider.client";

/**
 * Hands the cart that the server of the cart page loaded to `CartProvider`, once per mount; `null` when loading it failed.
 * A layout effect commits the seed before the browser paints, so a client-side mount never shows the idle skeleton.
 */
export function useCartSeed(cart: CartData | null): void {
  const seed = useCartSeeder();
  const seededRef = useRef(false);

  useLayoutEffect(() => {
    if (seededRef.current) return;
    seededRef.current = true;
    seed(cart);
  }, [cart, seed]);
}
