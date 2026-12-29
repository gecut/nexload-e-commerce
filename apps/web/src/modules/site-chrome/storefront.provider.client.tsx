"use client";

import type { ReactNode } from "react";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { RouterProvider } from "react-aria-components";

import { AccountGateProvider } from "@/modules/auth/client";
import { CartProvider, DeferredCartDrawer } from "@/modules/carts";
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
