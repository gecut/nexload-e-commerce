"use client";

import type { ReactNode } from "react";

import { I18nProvider } from "@heroui/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { CartDrawer, CartProvider } from "@/modules/cart";
import { signedOutEvent } from "@/shared/lib/signed-out";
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

  // React Aria reads direction and number format from this locale: arrow keys
  // in horizontal radio groups and tabs follow RTL, and its own number output
  // (progress and slider value text) uses Persian digits. Money and other
  // display numbers do not use it; they go through the persian formatters.
  return (
    <I18nProvider locale="fa-IR">
      <OverlayProvider>
        <CartProvider>
          {children}
          <CartDrawer />
        </CartProvider>
      </OverlayProvider>
    </I18nProvider>
  );
}
