import type { Metadata } from "next";

import { cookies } from "next/headers";
import { Suspense } from "react";

import { CartPage } from "@/modules/cart";
import { hasSessionCookie } from "@/shared/lib/session-cookies";
import { RouteLoading } from "@/shared/ui/route-loading";

export const metadata: Metadata = {
  robots: { follow: false, index: false, },
  title: "سبد خرید",
};

// Cookie presence only, no `auth.me`: the cart must render while the CMS is down, and `/checkout` verifies the session.
async function CartWithSessionState() {
  const cookieStore = await cookies();

  return <CartPage initial={{ isAuthenticated: hasSessionCookie(cookieStore.getAll()) }} />;
}

export default function CartRoute() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <CartWithSessionState />
    </Suspense>
  );
}
