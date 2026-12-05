"use client";

import type { ReactNode } from "react";

import { Button } from "@heroui/react";
import { cn } from "@heroui/styles";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import {
  CloseCircle as CloseIcon,
  HamburgerMenu as MenuIcon,
} from "@solar-icons/react-perf/category/ui/Linear";
import { UserCircle as UserIcon } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { cartFocusReturnProps, useCart } from "@/modules/cart";
import { siteAssets } from "@/shared/config/site";
import { api } from "@/shared/lib/api.client";
import { formatNumber } from "@/shared/lib/format";
import { signedOutEvent } from "@/shared/lib/signed-out";
import { CLOSE_MENU_LABEL } from "@/shared/ui/close-labels";
import { useOverlay } from "@/shared/ui/overlay";

import type { HeaderCategory, NavigationItem } from "./_navigation-types";

import { cartLabel as getCartLabel } from "./_cart-label";
import { HeaderCategoryMenu } from "./_header-category-menu";
import { HeaderSearch } from "./_header-search";
import { MobileNavigationDrawer } from "./_mobile-navigation-drawer";

type HeaderClientProps = {
  categories: HeaderCategory[];
  children: ReactNode;
  navigation: NavigationItem[];
  storeName: string;
};

async function fetchAccountSnapshot() {
  const user = await api.auth.me({});

  return {
    userName: user.displayName ?? "حساب من",
  };
}

function isDesktopNavigationItemCurrent(pathname: string, url: string) {
  return pathname === url || (url !== "/" && pathname.startsWith(`${url}/`));
}

export function HeaderClient({
  categories,
  children,
  navigation,
  storeName,
}: HeaderClientProps) {

  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);

  const { itemCount: cartCount, openCart } = useCart();
  const { closeOverlay, isOpen: isOverlayOpen, openOverlay } = useOverlay();
  const open = isOverlayOpen("mobile-menu");
  const isHomePath = pathname === "/";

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

    return () => window.removeEventListener(signedOutEvent, clearAccount);
  }, []);

  useEffect(() => {
    if (!isHomePath) return;

    const sentinel = document.createElement("span");
    sentinel.ariaHidden = "true";
    sentinel.style.cssText =
      "position:absolute;inset-block-start:24px;inline-size:1px;block-size:1px;pointer-events:none";
    document.body.prepend(sentinel);
    const observer = new IntersectionObserver(([entry]) =>
      setScrolled(!(entry?.isIntersecting ?? true)),
    );
    observer.observe(sentinel);

    return () => {
      observer.disconnect();
      sentinel.remove();
    };
  }, [isHomePath]);


  const elevated = !isHomePath || scrolled || open;
  const cartLabel = getCartLabel(cartCount);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-header flex h-20 items-center px-4 sm:px-6 will-change-transform",
        "transition-[background-color,box-shadow,translate] duration-base motion-reduce:transition-none",
        elevated
          ? "translate-y-0 bg-surface/90 shadow-overlay backdrop-blur-md"
          : "translate-y-5 bg-transparent shadow-none",
      )}
    >
      <nav
        aria-label="ناوبری اصلی"
        className="site-container text-surface-foreground flex items-center gap-5"
      >
        {/* Below lg the drawer holds the navigation; below xl it also holds the only */}
        {/* product search (the header search needs xl), so the trigger stays until xl. */}
        <Button
          aria-controls="mobile-navigation"
          aria-expanded={open}
          aria-label={open ? CLOSE_MENU_LABEL : "باز کردن منو"}
          className="border-border hover:bg-surface-secondary inline-flex size-11 min-w-11 shrink-0 items-center justify-center rounded-control border transition-colors xl:hidden cursor-pointer"
          onPress={() => (open ? closeOverlay() : openOverlay("mobile-menu"))}
          type="button"
          isIconOnly
          variant="ghost"
        >
          {open ? (
            <CloseIcon className="size-6" />
          ) : (
            <MenuIcon className="size-6" />
          )}
        </Button>

        {children}

        <div className="hidden min-w-0 flex-1 items-center gap-1 lg:flex lg:flex-none">
          <HeaderCategoryMenu categories={categories} />
          {navigation.map((item) => {
            const isCurrent = isDesktopNavigationItemCurrent(
              pathname,
              item.url,
            );

            return (
              <Link
                key={`${item.url}-${item.label}`}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "text-muted hover:bg-surface-secondary hover:text-surface-foreground rounded-control px-3 py-2 type-body font-semibold transition-colors",
                  isCurrent &&
                    "aria-[current=page]:bg-surface-secondary aria-[current=page]:text-surface-foreground",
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

        <HeaderSearch className="hidden w-full max-w-xs xl:block" />

        <div className="ms-auto flex items-center gap-inline">
          <Link
            aria-label={userName ?? "ورود به حساب کاربری"}
            className="border-border hover:bg-surface-secondary inline-flex min-h-11 items-center gap-2 rounded-control border px-3 type-body font-semibold transition-colors"
            href={userName ? "/profile" : "/auth"}
          >
            <UserIcon className="size-5" />
            <span className="hidden max-w-24 truncate lg:inline">
              {userName ?? "ورود"}
            </span>
          </Link>
          <Button
            aria-label={cartLabel}
            className="relative"
            {...cartFocusReturnProps("trigger")}
            onPress={() => openCart()}
            type="button"
            isIconOnly
            size="lg"
            variant="primary"
          >
            <BagIcon className="size-5" />
            {cartCount > 0 ? (
              <span
                aria-hidden="true"
                className="bg-accent text-accent-foreground absolute -inset-s-2 -top-2 inline-flex min-w-5 items-center justify-center rounded-full px-1 type-label"
              >
                {formatNumber(cartCount)}
              </span>
            ) : null}
          </Button>
        </div>
      </nav>

      <MobileNavigationDrawer
        categories={categories}
        logo={siteAssets.logo}
        navigation={navigation}
        onClose={(options) => closeOverlay(options)}
        open={open}
        storeName={storeName}
        userName={userName}
      />
    </header>

  );
}
