"use client";

import { buttonVariants, cn } from "@heroui/styles";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { api } from "@/shared/lib/api.client";
import { cartUpdatedEvent } from "@/shared/lib/cart-events";
import { BagIcon, CloseIcon, MenuIcon, UserIcon } from "@/shared/ui/icons";

import type { NavigationItem } from "./header";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";

type HeaderClientProps = {
  children: ReactNode;
  navigation: NavigationItem[];
};

const initialMenuFocusableSelector = "a[href], button:not([disabled])";
const menuFocusableSelector =
  "a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])";

async function fetchAccountSnapshot() {
  const [user, cart] = await Promise.all([api.auth.me({}), api.cart.get({})]);
  return {
    cartCount: cart.items.reduce((total, item) => total + item.quantity, 0),
    userName: user.displayName ?? "حساب من",
  };
}

function isDesktopNavigationItemCurrent(pathname: string, url: string) {
  return pathname === url || (url !== "/" && pathname.startsWith(`${url}/`));
}

function getCartLabel(cartCount: number) {
  if (cartCount <= 0) return "سبد خرید";

  return `سبد خرید، ${cartCount.toLocaleString("fa-IR")} کالا`;
}

export function HeaderClient({ children, navigation }: HeaderClientProps) {
  const pathname = usePathname();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const isHomePath = pathname === "/";
  const open = openForPath === pathname;

  useEffect(() => {
    let active = true;
    const refreshAccount = () => {
      void fetchAccountSnapshot()
        .then((snapshot) => {
          if (!active) return;
          setCartCount(snapshot.cartCount);
          setUserName(snapshot.userName);
        })
        .catch(() => {
          if (!active) return;
          setCartCount(0);
          setUserName(null);
        });
    };
    refreshAccount();

    window.addEventListener(cartUpdatedEvent, refreshAccount);

    return () => {
      active = false;
      window.removeEventListener(cartUpdatedEvent, refreshAccount);
    };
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

  useEffect(() => {
    if (!open) return;

    const menuButton = menuButtonRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const animationFrame = requestAnimationFrame(() => {
      menuRef.current
        ?.querySelector<HTMLElement>(initialMenuFocusableSelector)
        ?.focus();
    });
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenForPath(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      cancelAnimationFrame(animationFrame);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
      menuButton?.focus();
    };
  }, [open]);

  function trapMenuFocus(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;

    const focusable = menuRef.current?.querySelectorAll<HTMLElement>(
      menuFocusableSelector,
    );
    if (!focusable?.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  const elevated = !isHomePath || scrolled || open;
  const cartLabel = getCartLabel(cartCount);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 flex h-20 items-center px-4 sm:px-6 shadow-foreground/5 backdrop-blur-md",
        "transition-[background-color,box-shadow,translate] duration-300 motion-reduce:transition-none",
        elevated
          ? "translate-y-0 bg-surface/90 shadow-2xl"
          : "translate-y-5 bg-transparent shadow-none",
      )}
    >
      <nav
        aria-label="ناوبری اصلی"
        className="site-container text-surface-foreground flex items-center gap-5"
      >
        <button
          ref={menuButtonRef}
          aria-controls="mobile-navigation"
          aria-expanded={open}
          aria-label={open ? "بستن منو" : "باز کردن منو"}
          className="border-border hover:bg-surface-secondary inline-flex size-11 items-center justify-center rounded-xl border transition-colors md:hidden"
          onClick={() =>
            setOpenForPath((current) =>
              current === pathname ? null : pathname,
            )
          }
          type="button"
        >
          {open ? (
            <CloseIcon className="size-6" />
          ) : (
            <MenuIcon className="size-6" />
          )}
        </button>

        {children}

        <div className="hidden flex-1 items-center gap-1 md:flex">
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
                  "text-muted hover:bg-surface-secondary hover:text-surface-foreground rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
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

        <div className="ms-auto flex items-center gap-2">
          <Link
            aria-label={userName ?? "ورود به حساب کاربری"}
            className="border-border hover:bg-surface-secondary inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm font-bold transition-colors"
            href={userName ? "/profile" : "/auth"}
          >
            <UserIcon className="size-5" />
            <span className="hidden max-w-24 truncate lg:inline">
              {userName ?? "ورود"}
            </span>
          </Link>
          <Link
            aria-label={cartLabel}
            className={cn(
              buttonVariants({
                variant: "primary",
                isIconOnly: true,
                size: "lg",
              }),
            )}
            href="/cart"
          >
            <BagIcon className="size-5" />
            {cartCount > 0 ? (
              <span className="bg-accent text-accent-foreground absolute -inset-s-2 -top-2 inline-flex min-w-5 items-center justify-center rounded-full px-1 text-[10px] leading-5 font-black">
                {cartCount.toLocaleString("fa-IR")}
              </span>
            ) : null}
          </Link>
        </div>
      </nav>

      {open ? (
        <>
          <button
            aria-label="بستن منو"
            className="bg-foreground/45 fixed inset-0 top-20 -z-10 backdrop-blur-sm md:hidden"
            onClick={() => setOpenForPath(null)}
            type="button"
          />
          <div
            ref={menuRef}
            aria-label="منوی اصلی"
            aria-modal="true"
            className="bg-background text-foreground absolute inset-x-4 top-[5.5rem] rounded-3xl p-4 shadow-2xl md:hidden"
            id="mobile-navigation"
            onKeyDown={trapMenuFocus}
            role="dialog"
          >
            <ul className="grid gap-1">
              {navigation.map((item) => {
                const isCurrent = pathname === item.url;

                return (
                  <li key={`${item.url}-${item.label}`}>
                    <Link
                      aria-current={isCurrent ? "page" : undefined}
                      className={cn(
                        "hover:bg-overlay block rounded-xl px-4 py-3 font-bold transition-colors",
                        isCurrent &&
                          "aria-[current=page]:bg-accent/8 aria-[current=page]:text-accent",
                      )}
                      href={item.url}
                      onClick={() => setOpenForPath(null)}
                      rel={item.newTab ? "noreferrer" : undefined}
                      target={item.newTab ? "_blank" : undefined}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t pt-3">
              <Link
                className="bg-accent text-accent-foreground rounded-xl px-3 py-3 text-center text-sm font-bold"
                href={userName ? "/profile" : "/auth"}
                onClick={() => setOpenForPath(null)}
              >
                حساب کاربری
              </Link>
              <Link
                className="bg-accent text-accent-foreground rounded-xl px-3 py-3 text-center text-sm font-bold"
                href="/cart"
                onClick={() => setOpenForPath(null)}
              >
                سبد خرید
              </Link>
            </div>
          </div>
        </>
      ) : null}
    </header>
  );
}
