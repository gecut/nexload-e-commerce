import type { Metadata } from "next";

import { navigation } from "next/cache";
import { cookies, headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { getSiteChrome } from "@/modules/content/server";
import { forwardedCookieHeader, hasSessionCookie } from "@/shared/lib";
import { logWebError, serverApi, webTraceId } from "@/shared/lib/server";

import type { CartData } from "./_state.types";

import { CartPageSkeleton } from "./_page.skeleton";
import { CartPage } from "./cart.page.client";
import { CartSeed } from "./seed.comp.client";

const emptyCart: CartData = { id: "", items: [], subtotal: 0 };

export const cartRouteMetadata: Metadata = {
  robots: { follow: false, index: false },
  title: "سبد خرید",
};

/** The visitor's cart, or `null` when the API call failed; the failure is logged here because it degrades to an error state. */
async function loadSeedCart(traceId: string): Promise<CartData | null> {
  const startedAt = performance.now();

  try {
    return await (await serverApi()).cart.get({});
  } catch (error) {
    unstable_rethrow(error);
    logWebError(
      {
        component: "cart",
        durationMs: performance.now() - startedAt,
        event: "web.cart.seed_failed",
        traceId,
      },
      error,
      "Cart seed failed; the cart shows an error state",
    );

    return null;
  }
}

/**
 * Brings the cart along with the cart page, so a direct visit does not wait for the browser to ask. Every other page
 * leaves the cart to the browser (`CartProvider`). Without a session or guest cookie it seeds an empty cart: a
 * cookieless server call would mint a guest id whose `Set-Cookie` never reaches the browser.
 */
async function ServerCart() {
  // Only a visit reads the cart: many links lead here, and none of their prefetches may ask the API.
  await navigation();
  await connection();
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);

  if (forwardedCookieHeader(cookieStore.getAll()) === null) return <CartSeed cart={emptyCart} />;

  return <CartSeed cart={await loadSeedCart(webTraceId(requestHeaders))} />;
}

// Cookie presence only, no `auth.me`: the cart must render while the CMS is down, and `/checkout` verifies the session.
// `getSiteChrome` falls back on a CMS failure, so the empty cart's category chips and the purchase notes never block the page.
async function CartWithSessionState() {
  await navigation();
  const [cookieStore, { categories, productPage }] = await Promise.all([
    cookies(),
    getSiteChrome(),
  ]);
  const visitorCookies = cookieStore.getAll();

  return (
    <CartPage
      categories={categories}
      notes={productPage.purchaseNotes}
      initial={{
        isAuthenticated: hasSessionCookie(visitorCookies),
        isEmpty: forwardedCookieHeader(visitorCookies) === null,
      }}
    />
  );
}

export function CartRoutePage() {
  return (
    <>
      <Suspense fallback={null}>
        <ServerCart />
      </Suspense>
      <Suspense fallback={<CartPageSkeleton />}>
        <CartWithSessionState />
      </Suspense>
    </>
  );
}
