import type { Metadata } from "next";

import { cookies } from "next/headers";
import { Suspense } from "react";

import { getSiteChrome } from "@/modules/content/server";
import { hasSessionCookie } from "@/shared/lib";
import { RouteLoading } from "@/shared/ui";

import { CartPage } from "./cart.page.client";

export const cartRouteMetadata: Metadata = {
  robots: { follow: false, index: false },
  title: "سبد خرید",
};

// Cookie presence only, no `auth.me`: the cart must render while the CMS is down, and `/checkout` verifies the session.
// `getSiteChrome` falls back on a CMS failure, so the empty cart's category chips and the purchase notes never block the page.
async function CartWithSessionState() {
  const [cookieStore, { categories, productPage }] = await Promise.all([
    cookies(),
    getSiteChrome(),
  ]);

  return (
    <CartPage
      categories={categories}
      notes={productPage.purchaseNotes}
      initial={{ isAuthenticated: hasSessionCookie(cookieStore.getAll()) }}
    />
  );
}

export function CartRoutePage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <CartWithSessionState />
    </Suspense>
  );
}
