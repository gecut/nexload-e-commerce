import type { Metadata } from "next";

import { cookies } from "next/headers";
import { Suspense } from "react";

import { CartPage } from "@/modules/cart";
import { getSiteChrome } from "@/modules/content/server";
import { hasSessionCookie } from "@/shared/lib/session-cookies";
import { RouteLoading } from "@/shared/ui/route-loading";

export const metadata: Metadata = {
  robots: { follow: false, index: false, },
  title: "سبد خرید",
};

// Cookie presence only, no `auth.me`: the cart must render while the CMS is down, and `/checkout` verifies the session.
// `getSiteChrome` falls back on a CMS failure, so the empty cart's category chips never block the page.
async function CartWithSessionState() {
  const [cookieStore, { categories }] = await Promise.all([cookies(), getSiteChrome()]);

  return (
    <CartPage
      categories={categories}
      initial={{ isAuthenticated: hasSessionCookie(cookieStore.getAll()) }}
    />
  );
}

export default function CartRoute() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <CartWithSessionState />
    </Suspense>
  );
}
