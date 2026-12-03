"use client";

import type { ReactNode } from "react";

import { CartDrawer, CartProvider } from "@/modules/cart";
import { OverlayProvider } from "@/shared/ui/overlay";

export type StorefrontProvidersProps = {
  children: ReactNode;
};

export function StorefrontProviders({ children }: StorefrontProvidersProps) {
  return (
    <OverlayProvider>
      <CartProvider>
        {children}
        <CartDrawer />
      </CartProvider>
    </OverlayProvider>
  );
}
