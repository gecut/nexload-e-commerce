"use client";

import { CartDrawer, CartProvider } from "@/modules/cart";
import { OverlayProvider } from "@/shared/ui/overlay";

import type { ReactNode } from "react";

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
