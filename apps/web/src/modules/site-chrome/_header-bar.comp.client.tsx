"use client";

import type { ReactNode } from "react";

import { Button } from "@heroui/react";
import { cn } from "@heroui/styles";
import { Magnifer } from "@solar-icons/react-perf/category/search/Linear";
import { Bag } from "@solar-icons/react-perf/category/shopping/Linear";
import {
  CloseCircle,
  HamburgerMenu,
} from "@solar-icons/react-perf/category/ui/Linear";
import { UserCircle } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { cartFocusReturnProps, useCart } from "@/modules/carts";
import { DeferredDesktopSearch, DeferredMobileSearchSheet } from "@/modules/search/client";
import { brandAssets, formatNumber, signedInEvent, signedOutEvent } from "@/shared/lib";
import { fetchCurrentUser } from "@/shared/lib/client";
import { CLOSE_MENU_LABEL, LatePart, PathnameBoundary, useOverlay } from "@/shared/ui";

import type { HeaderCategory, NavigationItem } from "./_navigation.types";

import { useBrowserThemeColor } from "./_browser-theme-color.hook.client";
import { formatCartLabel } from "./_cart-label.util";
import { HeaderCategoryMenu } from "./_header-category-menu.comp.client";
import { desktopNavigation } from "./_header-navigation.util";
import { isHeaderOnHero, isHomePath } from "./_header-on-hero.util";

// Closed when the page opens, so they come after the page or with the first opening.
const loadNavigationDrawer = () => import("./_mobile-navigation-drawer.comp.client").then((module) => module.MobileNavigationDrawer);

type HeaderBarProps = {
  categories: HeaderCategory[];
  children: ReactNode;
  navigation: NavigationItem[];
  storeName: string;
};

type HeaderBarFrameProps = HeaderBarProps & {
  /** `null` in the shell that every address of a route shares. */
  pathname: string | null;
};

async function fetchAccountSnapshot() {
  const user = await fetchCurrentUser();

  return {
    userName: user.displayName ?? "حساب من",
  };
}

function isDesktopNavigationItemCurrent(pathname: string | null, url: string) {
  return pathname !== null && (pathname === url || (url !== "/" && pathname.startsWith(`${url}/`)));
}

// The home header turns white (globals.css, header-fade) once the page has scrolled this far.
const HEADER_TONE_SWITCH_PX = 24;

export function HeaderBar(props: HeaderBarProps) {
  return <PathnameBoundary>{(pathname) => <HeaderBarFrame {...props} pathname={pathname} />}</PathnameBoundary>;
}

function HeaderBarFrame({
  categories,
  children,
  navigation,
  pathname,
  storeName,
}: HeaderBarFrameProps) {
  const [scrolled, setScrolled] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);

  const { itemCount: cartCount, openCart } = useCart();
  const {
    activeOverlay,
    closeOverlay,
    isOpen: isOverlayOpen,
    openOverlay,
  } = useOverlay();
  const open = isOverlayOpen("mobile-menu");
  const startsWithHero = pathname !== null && isHomePath(pathname);

  const refreshAccount = useCallback(() => {
    void fetchAccountSnapshot()
      .then((snapshot) => {
        setUserName(snapshot.userName);
      })
      .catch(() => {
        setUserName(null);
      });
  }, []);

  useEffect(() => {
    refreshAccount();
  }, [refreshAccount]);

  useEffect(() => {
    const clearAccount = () => setUserName(null);
    window.addEventListener(signedOutEvent, clearAccount);
    // An inline sign-in (the account gate) keeps this header mounted, so it reads the new account itself.
    window.addEventListener(signedInEvent, refreshAccount);

    return () => {
      window.removeEventListener(signedOutEvent, clearAccount);
      window.removeEventListener(signedInEvent, refreshAccount);
    };
  }, [refreshAccount]);

  useEffect(() => {
    if (!startsWithHero) return;

    const sentinel = document.createElement("span");
    sentinel.ariaHidden = "true";
    sentinel.style.cssText =
      `position:absolute;inset-block-start:${HEADER_TONE_SWITCH_PX}px;inline-size:1px;block-size:1px;pointer-events:none`;
    document.body.prepend(sentinel);
    const observer = new IntersectionObserver(([entry]) =>
      setScrolled(!(entry?.isIntersecting ?? true)),
    );
    observer.observe(sentinel);

    return () => {
      observer.disconnect();
      sentinel.remove();
    };
  }, [startsWithHero]);

  // Transparent with white content over the blue home hero; the white surface with dark content
  // everywhere else, after a scroll, and while any menu, sheet or drawer is open.
  const onHero = isHeaderOnHero({
    isHomePath: startsWithHero,
    overlayOpen: activeOverlay !== null,
    scrolled,
  });
  useBrowserThemeColor(onHero, pathname);
  const desktopItems = desktopNavigation(navigation);
  const cartLabel = formatCartLabel(cartCount);

  // Sticky: below the contact top banner while it shows, then at the top (globals.css, header-sticky). The transparent home header floats 1.25rem down only from lg.
  const offset = onHero ? "translate-y-0 lg:translate-y-5" : "translate-y-0";

  return (
    <>
      <header
        data-site-header=""
        className={cn(
          "group/header z-header header-sticky sm:px-6 lg:h-20",
          "header-tone",
          // Flat: a solid white surface, with no hairline, blur or shadow. On the home page the white
          // fades in behind the bar when it leaves the hero or a menu opens (header-fade).
          // Over the hero every focus indicator turns white, since the accent one would vanish on the blue.
          // flat-exception: focus ring. focus-on-accent only recolours the focus indicator; it adds no line.
          startsWithHero ? "header-fade" : "bg-surface",
          onHero ? "focus-on-accent" : null,
          offset,
        )}
        data-on-hero={onHero || undefined}
      >
        <nav
          aria-label="ناوبری اصلی"
          className={cn(
            "header-tone site-container relative flex h-14 items-center gap-5 lg:h-full",
            onHero ? "text-accent-foreground" : "text-surface-foreground",
          )}
        >
          {/* Below lg the drawer holds the navigation and the second row the search; from lg the bar shows both. */}
          <Button
            aria-controls="mobile-navigation"
            aria-expanded={open}
            aria-label={open ? CLOSE_MENU_LABEL : "باز کردن منو"}
            // Flat: a soft pill on the white bar, transparent over the hero; no edge line (spec §1.3).
            className={cn(
              "rounded-soft header-tone inline-flex size-11 min-w-11 shrink-0 cursor-pointer items-center justify-center lg:hidden",
              onHero
                ? "text-accent-foreground pointer-fine:hover:bg-white/15"
                : "bg-surface-secondary text-surface-foreground pointer-fine:hover:bg-surface-tertiary",
            )}
            onPress={() => (open ? closeOverlay() : openOverlay("mobile-menu"))}
            type="button"
            isIconOnly
            variant="ghost"
          >
            {open ? (
              <CloseCircle className="size-6" />
            ) : (
              <HamburgerMenu className="size-6" />
            )}
          </Button>

          {/* Below lg the brand sits in the exact middle of the screen (the container's padding is
              symmetric); from lg it takes its place in the row. */}
          <div className="absolute inset-x-0 mx-auto w-fit lg:static lg:mx-0">
            {children}
          </div>

          <div className="hidden min-w-0 flex-1 items-center gap-2 lg:flex lg:flex-none">
            <HeaderCategoryMenu categories={categories} pathname={pathname} />
            {desktopItems.map((item) => {
              const isCurrent = isDesktopNavigationItemCurrent(
                pathname,
                item.url,
              );

              return (
                <Link
                  key={`${item.url}-${item.label}`}
                  aria-current={isCurrent ? "page" : undefined}
                  className={cn(
                    "h-control rounded-soft type-body header-tone inline-flex items-center px-3 font-semibold",
                    onHero
                      ? "text-accent-foreground pointer-fine:hover:bg-white/15"
                      : "text-muted pointer-fine:hover:bg-surface-secondary pointer-fine:hover:text-surface-foreground",
                    isCurrent &&
                      (onHero
                        ? "aria-[current=page]:bg-white/15"
                        : "aria-[current=page]:bg-surface-secondary aria-[current=page]:text-surface-foreground"),
                  )}
                  href={item.url}
                  rel={item.newTab ? "noreferrer" : undefined}
                  target={item.newTab ? "_blank" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* From lg the search sits compact beside the account and cart controls, all three one control tall. */}
          {/* gap-2 below lg: the centred brand needs the room beside the search and cart buttons. */}
          <div className="lg:gap-inline ms-auto flex shrink-0 items-center gap-2">
            <DeferredDesktopSearch categories={categories} />
            {/* Below lg: opens the full-screen search sheet (`data-search-trigger`) and its keyboard. */}
            <Button
              aria-haspopup="dialog"
              aria-label="جست‌وجو در محصولات"
              className={cn(
                "header-tone size-control min-w-control rounded-soft inline-flex shrink-0 cursor-pointer items-center justify-center lg:hidden",
                onHero
                  ? "text-accent-foreground pointer-fine:hover:bg-white/15"
                  : "bg-surface-secondary text-surface-foreground pointer-fine:hover:bg-surface-tertiary",
              )}
              data-search-trigger=""
              // The sheet listens for the native click on `[data-search-trigger]`. React Aria
              // cancels the native click of Enter and Space, so a keyboard press replays it as
              // `click()` (detail 0, which the sheet reads as a keyboard open).
              onPress={(event) => {
                if (event.pointerType === "keyboard") (event.target as HTMLElement).click();
              }}
              type="button"
              isIconOnly
              variant="ghost"
            >
              <Magnifer className="size-5" />
            </Button>
            <Link
              aria-label={userName ?? "ورود به حساب کاربری"}
              className={cn(
                "h-control min-w-control rounded-soft type-body header-tone hidden items-center justify-center gap-2 px-3 font-semibold lg:inline-flex",
                // Over the hero: the same faint glass as the search field beside it.
                onHero
                  ? "text-accent-foreground bg-white/10 backdrop-blur-md pointer-fine:hover:bg-white/15"
                  : "bg-surface-secondary text-surface-foreground pointer-fine:hover:bg-surface-tertiary",
              )}
              href={userName ? "/profile" : "/auth"}
            >
              <UserCircle className="size-5" />
              <span className="max-w-24 truncate">{userName ?? "ورود"}</span>
            </Link>
            <Button
              aria-label={cartLabel}
              // On the blue hero the filled button is white with accent text (owner rule for accent ground).
              className={cn(
                "header-tone size-control min-w-control relative",
                onHero &&
                  "text-accent bg-white active:bg-white/92 pointer-fine:hover:bg-white/95",
              )}
              {...cartFocusReturnProps("trigger")}
              onPress={() => openCart()}
              type="button"
              isIconOnly
              variant="primary"
            >
              <Bag className="size-5" />
              {cartCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="bg-accent text-accent-foreground type-label absolute -inset-s-2 -top-1 inline-flex min-w-5 items-center justify-center rounded-full px-1 lg:-top-2"
                >
                  {formatNumber(cartCount)}
                </span>
              ) : null}
            </Button>
          </div>
        </nav>
      </header>

      {/* Outside the header: its transform would make the header the containing block of the drawer's fixed layers. */}
      <LatePart isOpen={open} load={loadNavigationDrawer} onUnavailable={() => closeOverlay()}>
        {(MobileNavigationDrawer) => (
          <MobileNavigationDrawer
            categories={categories}
            logo={brandAssets.tile}
            navigation={navigation}
            onClose={(options) => closeOverlay(options)}
            onOpen={() => openOverlay("mobile-menu")}
            open={open}
            pathname={pathname}
            storeName={storeName}
            userName={userName}
          />
        )}
      </LatePart>

      {/* Opens from the header's search button (`data-search-trigger`); portalled to <body> after hydration. */}
      <DeferredMobileSearchSheet categories={categories} pathname={pathname} />
    </>
  );
}
