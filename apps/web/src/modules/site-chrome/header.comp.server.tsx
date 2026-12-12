import { buttonVariants } from "@heroui/styles";
import { AltArrowDown } from "@solar-icons/react-perf/category/arrows/Linear";
import { Magnifer } from "@solar-icons/react-perf/category/search/Linear";
import { Bag } from "@solar-icons/react-perf/category/shopping/Linear";
import { HamburgerMenu } from "@solar-icons/react-perf/category/ui/Linear";
import { UserCircle } from "@solar-icons/react-perf/category/users/Linear";
import { cookies, headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { type CartData, CartSeed } from "@/modules/carts";
import { getSiteChrome } from "@/modules/content/server";
import {
  BRAND_NAME,
  brandAssets,
  fallbackNavigation,
  forwardedCookieHeader,
} from "@/shared/lib";
import { logWebError, serverApi, webTraceId } from "@/shared/lib/server";

import { HeaderBar } from "./_header-bar.comp.client";
import { desktopNavigation, headerNavigation } from "./_header-navigation.util";
import { HeaderSearchForm } from "./_search-form.comp";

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
      <HeaderBar
        categories={categories}
        navigation={headerNavigation(navigation)}
        storeName={storeName}
      >
        <Link
          className="min-h-control-sm flex shrink-0 items-center gap-2"
          href="/"
        >
          {/* The bare brandmark: orange on the white page, white over the blue home hero. Both stay
              stacked and crossfade with the rest of the header (header-tone). */}
          <span className="relative block size-fit shrink-0">
            <Image
              alt=""
              className="header-tone group-data-[on-hero=true]/header:opacity-0"
              height={30}
              src={brandAssets.brandmark}
              unoptimized
              width={40}
            />
            <Image
              alt=""
              className="header-tone absolute inset-0 opacity-0 group-data-[on-hero=true]/header:opacity-100"
              height={30}
              src={brandAssets.brandmarkWhite}
              unoptimized
              width={40}
            />
          </span>
          {/* Same size and weight as the navigation links beside it. */}
          {/* Below 360px only the mark stays in the centre, so the name never runs under the buttons. */}
          <span className="type-body font-semibold max-[22.5rem]:sr-only">
            {storeName}
          </span>
        </Link>
      </HeaderBar>
      {/* Its own boundary: only the cart seed is dynamic, the navigation stays in the static shell. */}
      <Suspense fallback={null}>
        <HeaderCart />
      </Suspense>
    </>
  );
}

/**
 * Static header shown while the site chrome loads. It mirrors the live `HeaderBar` box for box (one
 * row: below `lg` the menu, the centred brand, search and cart; from `lg` the navigation and the
 * compact search beside the account and cart; flat with no edge line), so swapping
 * it for the live header moves nothing.
 */
export function HeaderFallback() {
  return (
    <header className="z-header bg-surface text-surface-foreground fixed inset-x-0 top-(--top-banner-height) sm:px-6 lg:h-20">
      <nav
        aria-label="ناوبری اصلی"
        className="site-container relative flex h-14 items-center gap-5 lg:h-full"
      >
        <span
          aria-hidden
          className="bg-surface-secondary rounded-soft grid size-11 min-w-11 shrink-0 place-items-center lg:hidden"
        >
          <HamburgerMenu aria-hidden="true" className="size-6" />
        </span>
        <Link
          className="min-h-control-sm absolute inset-x-0 mx-auto flex w-fit shrink-0 items-center gap-2 lg:static lg:mx-0"
          href="/"
        >
          <Image
            alt=""
            height={30}
            src={brandAssets.brandmark}
            unoptimized
            width={40}
          />
          <span className="type-body font-semibold max-[22.5rem]:sr-only">
            {BRAND_NAME}
          </span>
        </Link>
        <div className="hidden min-w-0 flex-1 items-center gap-2 lg:flex lg:flex-none">
          <span
            aria-hidden
            className="text-muted min-h-control-sm type-body rounded-soft inline-flex shrink-0 items-center gap-1 px-3 font-semibold whitespace-nowrap"
          >
            دسته‌بندی‌ها
            <AltArrowDown aria-hidden="true" className="size-4" />
          </span>
          {desktopNavigation(fallbackNavigation).map((item) => (
            <Link
              key={`${item.url}-${item.label}`}
              className="min-h-control-sm type-body text-muted rounded-soft inline-flex items-center px-3 py-2 font-semibold"
              href={item.url}
            >
              {item.label}
            </Link>
          ))}
        </div>
        <div className="lg:gap-inline ms-auto flex shrink-0 items-center gap-2">
          <HeaderSearchForm
            backdrop="surface"
            className="hidden w-56 lg:block xl:w-64"
          />
          <span
            aria-hidden
            className="bg-surface-secondary rounded-soft grid size-11 min-w-11 shrink-0 place-items-center lg:hidden"
          >
            <Magnifer aria-hidden="true" className="size-5" />
          </span>
          <Link
            aria-label="ورود به حساب کاربری"
            className="bg-surface-secondary type-body rounded-soft hidden h-11 min-w-11 items-center justify-center gap-2 px-3 font-semibold lg:inline-flex"
            href="/auth"
          >
            <UserCircle className="size-5" />
            <span className="max-w-24 truncate">ورود</span>
          </Link>
          <Link
            aria-label="سبد خرید"
            className={buttonVariants({
              className: "relative size-11 min-w-11",
              isIconOnly: true,
              variant: "primary",
            })}
            href="/cart"
          >
            <Bag className="size-5" />
          </Link>
        </div>
      </nav>
    </header>
  );
}
