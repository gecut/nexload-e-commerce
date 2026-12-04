"use client";

import type { ReactNode } from "react";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { CartDrawer, CartProvider } from "@/modules/cart";
import { signedOutEvent } from "@/shared/lib/api.client";
import { OverlayProvider } from "@/shared/ui/overlay";

export type StorefrontProvidersProps = {
  children: ReactNode;
};

export function StorefrontProviders({ children }: StorefrontProvidersProps) {
  const router = useRouter();

  // Re-render the server tree when the session ends, so a protected route runs its server redirect.
  useEffect(() => {
    const refresh = () => router.refresh();
    window.addEventListener(signedOutEvent, refresh);

    return () => window.removeEventListener(signedOutEvent, refresh);
  }, [router]);

  return (
    <OverlayProvider>
      <CartProvider>
        {children}
        <CartDrawer />
      </CartProvider>
    </OverlayProvider>
  );
}
