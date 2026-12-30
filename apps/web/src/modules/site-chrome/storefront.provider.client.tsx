"use client";

import type { ReactNode } from "react";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { RouterProvider } from "react-aria-components";

import { AccountGateProvider } from "@/modules/auth/client";
import { DeferredCartDrawer } from "@/modules/carts";
import { CartProvider } from "@/modules/carts/features";
import { useSessionChange } from "@/shared/lib/client";
import { OverlayProvider, PersianLocaleProvider } from "@/shared/ui";

export type StorefrontProvidersProps = {
  children: ReactNode;
};

export function StorefrontProviders({ children }: StorefrontProvidersProps) {
  const router = useRouter();

  // The server tree belongs to the visitor: after a sign-out a protected route runs its server redirect.
  useSessionChange(useCallback(() => router.refresh(), [router]));

  // React Aria links (the search suggestions, menu items) navigate through the Next.js router
  // instead of reloading the document.
  return (
    <RouterProvider navigate={router.push} useHref={(href) => href}>
      <PersianLocaleProvider>
        <OverlayProvider>
          {/* The account gate sits outside the cart, so the cart drawer can open it for a guest's checkout. */}
          <AccountGateProvider>
            <CartProvider>
              {children}
              <DeferredCartDrawer />
            </CartProvider>
          </AccountGateProvider>
        </OverlayProvider>
      </PersianLocaleProvider>
    </RouterProvider>
  );
}
