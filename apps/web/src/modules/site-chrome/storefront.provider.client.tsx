"use client";

import type { ReactNode } from "react";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { CartDrawer, CartProvider } from "@/modules/carts";
import { signedOutEvent } from "@/shared/lib";
import { OverlayProvider, PersianLocaleProvider } from "@/shared/ui";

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
    <PersianLocaleProvider>
      <OverlayProvider>
        <CartProvider>
          {children}
          <CartDrawer />
        </CartProvider>
      </OverlayProvider>
    </PersianLocaleProvider>
  );
}
