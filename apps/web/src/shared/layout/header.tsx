import { HamburgerMenu as MenuIcon } from "@solar-icons/react-perf/category/ui/Linear";
import { cookies, headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";

import { type CartData, CartSeed } from "@/modules/cart";
import { getSiteChrome } from "@/modules/content/server";
import { BRAND_NAME } from "@/shared/config/labels";
import { fallbackNavigation, siteAssets } from "@/shared/config/site";
import { serverApi } from "@/shared/lib/api.server";
import { logWebError, webTraceId } from "@/shared/lib/logging";
import { forwardedCookieHeader } from "@/shared/lib/session-cookies";
import { LinkButton } from "@/shared/ui/link-button";
import { StaticImage as Image } from "@/shared/ui/static-image";

import { HeaderClient } from "./_header-client";
import { headerNavigation } from "./_header-navigation";

const emptyCart: CartData = { id: "", items: [], subtotal: 0 };

/** The visitor's cart, or `null` when the API call failed; the failure is logged here because it degrades to an error state. */
async function loadSeedCart(traceId: string): Promise<CartData | null> {
  const startedAt = performance.now();

  try {
    return await (await serverApi()).cart.get({});
  } catch (error) {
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
 * Loads the visitor's cart on the server and seeds the cart provider. Without a session or guest cookie it
 * seeds an empty cart: a cookieless server call would mint a guest id whose `Set-Cookie` never reaches the browser.
 */
async function HeaderCart() {
  const [cookieStore, requestHeaders] = await Promise.all([
    cookies(),
    headers(),
  ]);

  if (forwardedCookieHeader(cookieStore.getAll()) === null)
    return <CartSeed cart={emptyCart} />;

  return <CartSeed cart={await loadSeedCart(webTraceId(requestHeaders))} />;
}

/** Reads the cached site chrome itself, so the layout never waits for content. */
export async function Header() {
  const { categories, navigation, storeName } = await getSiteChrome();

  return (
    <>
      <HeaderClient
        categories={categories}
        navigation={headerNavigation(navigation)}
        storeName={storeName}
      >
        <Link
          className="min-h-control-sm flex shrink-0 items-center gap-2"
          href="/"
        >
          <Image alt={storeName} height={34} src={siteAssets.logo} width={34} />
          <span className="type-section-title">{storeName}</span>
        </Link>
      </HeaderClient>
      {/* Its own boundary: only the cart seed is dynamic, the navigation stays in the static shell. */}
      <Suspense fallback={null}>
        <HeaderCart />
      </Suspense>
    </>
  );
}

/** Static header shown while the site chrome loads. */
export function HeaderFallback() {
  return (
    <header className="z-header bg-surface text-surface-foreground shadow-raised fixed inset-x-0 top-0 flex h-20 items-center px-4 sm:px-6">
      <nav
        aria-label="ناوبری اصلی"
        className="site-container flex items-center gap-5"
      >
        <span
          aria-hidden
          className="rounded-control border-border grid size-11 place-items-center border md:hidden"
        >
          <MenuIcon aria-hidden="true" className="size-6" />
        </span>
        <Link
          className="min-h-control-sm flex shrink-0 items-center gap-2"
          href="/"
        >
          <Image
            alt={BRAND_NAME}
            height={34}
            src={siteAssets.logo}
            width={34}
          />
          <span className="type-section-title">{BRAND_NAME}</span>
        </Link>
        <div className="hidden flex-1 items-center gap-1 md:flex">
          {fallbackNavigation.map((item) => (
            <Link
              key={`${item.url}-${item.label}`}
              className="rounded-control type-body text-muted px-3 py-2 font-semibold"
              href={item.url}
            >
              {item.label}
            </Link>
          ))}
        </div>
        <div className="gap-inline type-body ms-auto flex items-center font-semibold">
          <LinkButton
            className="rounded-control type-body font-semibold"
            href="/auth"
            variant="outline"
          >
            ورود
          </LinkButton>
          <LinkButton
            className="rounded-control type-body font-semibold"
            href="/cart"
          >
            سبد خرید
          </LinkButton>
        </div>
      </nav>
    </header>
  );
}
