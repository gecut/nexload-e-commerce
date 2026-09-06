"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { siteAssets } from "@/shared/config/site";
import { api } from "@/shared/lib/api.client";
import { cartUpdatedEvent } from "@/shared/lib/cart-events";
import {
  BagIcon,
  CloseIcon,
  MenuIcon,
  UserIcon,
} from "@/shared/ui/icons";

export type NavigationItem = {
  label: string
  newTab: boolean
  url: string
};

type HeaderProps = {
  navigation: NavigationItem[]
  storeName: string
};

async function fetchAccountSnapshot() {
  const [user, cart] = await Promise.all([
    api.auth.me({}),
    api.cart.get({}),
  ]);
  return {
    cartCount: cart.items.reduce((total, item) => total + item.quantity, 0),
    userName: user.displayName ?? "حساب من",
  };
}

export function Header({ navigation, storeName }: HeaderProps) {
  const pathname = usePathname();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const home = pathname === "/";
  const open = openForPath === pathname;

  useEffect(() => {
    let active = true;
    const refreshAccount = () => {
      void fetchAccountSnapshot().then((snapshot) => {
        if (!active) return;
        setCartCount(snapshot.cartCount);
        setUserName(snapshot.userName);
      }).catch(() => {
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
    if (!home) return;
    const sentinel = document.createElement("span");
    sentinel.ariaHidden = "true";
    sentinel.style.cssText = "position:absolute;inset-block-start:24px;inline-size:1px;block-size:1px;pointer-events:none";
    document.body.prepend(sentinel);
    const observer = new IntersectionObserver(
      ([entry]) => setScrolled(!(entry?.isIntersecting ?? true)),
    );
    observer.observe(sentinel);
    return () => {
      observer.disconnect();
      sentinel.remove();
    };
  }, [home]);

  useEffect(() => {
    if (!open) return;
    const menuButton = menuButtonRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const animationFrame = requestAnimationFrame(() => {
      menuRef.current?.querySelector<HTMLElement>("a[href], button:not([disabled])")?.focus();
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

  function trapMenuFocus(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;
    const focusable = menuRef.current?.querySelectorAll<HTMLElement>(
      "a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])",
    );
    if (!focusable || focusable.length === 0) return;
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

  const elevated = !home || scrolled || open;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 flex h-20 items-center px-4 transition-[background-color,box-shadow,transform] duration-300 motion-reduce:transition-none sm:px-6 ${
        elevated
          ? "bg-brand-ink shadow-[0_8px_24px_rgb(16_25_105_/_0.2)]"
          : "translate-y-5 bg-transparent"
      }`}
    >
      <nav aria-label="ناوبری اصلی" className="site-container flex items-center gap-5 text-background">
        <button
          ref={menuButtonRef}
          aria-controls="mobile-navigation"
          aria-expanded={open}
          aria-label={open ? "بستن منو" : "باز کردن منو"}
          className="inline-flex size-11 items-center justify-center rounded-xl border border-background/25 transition-colors hover:bg-background/10 md:hidden"
          onClick={() => setOpenForPath((current) => current === pathname ? null : pathname)}
          type="button"
        >
          {open ? <CloseIcon className="size-6" /> : <MenuIcon className="size-6" />}
        </button>

        <Link className="flex shrink-0 items-center gap-2" href="/">
          <Image alt="" height={34} priority src={siteAssets.logo} width={34} />
          <span className="text-lg font-black lg:text-xl">{storeName}</span>
        </Link>

        <div className="hidden flex-1 items-center gap-1 md:flex">
          {navigation.map((item) => (
            <Link
              key={`${item.url}-${item.label}`}
              aria-current={pathname === item.url || (item.url !== "/" && pathname.startsWith(`${item.url}/`)) ? "page" : undefined}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-background/82 transition-colors hover:bg-background/10 hover:text-background aria-[current=page]:bg-background/10 aria-[current=page]:text-background"
              href={item.url}
              rel={item.newTab ? "noreferrer" : undefined}
              target={item.newTab ? "_blank" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="ms-auto flex items-center gap-2">
          <Link
            aria-label={userName ?? "ورود به حساب کاربری"}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-background/20 px-3 text-sm font-bold transition-colors hover:bg-background/10"
            href={userName ? "/profile" : "/auth"}
          >
            <UserIcon className="size-5" />
            <span className="hidden max-w-24 truncate lg:inline">{userName ?? "ورود"}</span>
          </Link>
          <Link
            aria-label={cartCount > 0 ? `سبد خرید، ${cartCount.toLocaleString("fa-IR")} کالا` : "سبد خرید"}
            className="relative inline-flex size-11 items-center justify-center rounded-xl bg-accent text-background shadow-[0_8px_20px_rgb(55_72_245_/_0.3)]"
            href="/cart"
          >
            <BagIcon className="size-5" />
            {cartCount > 0 ? (
              <span className="absolute -start-2 -top-2 inline-flex min-w-5 items-center justify-center rounded-full bg-background px-1 text-[10px] font-black leading-5 text-brand-ink">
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
            className="fixed inset-0 top-20 -z-10 bg-foreground/45 backdrop-blur-sm md:hidden"
            onClick={() => setOpenForPath(null)}
            type="button"
          />
          <div
            ref={menuRef}
            aria-label="منوی اصلی"
            aria-modal="true"
            className="absolute inset-x-4 top-[5.5rem] rounded-3xl bg-background p-4 text-foreground shadow-2xl md:hidden"
            id="mobile-navigation"
            onKeyDown={trapMenuFocus}
            role="dialog"
          >
            <ul className="grid gap-1">
              {navigation.map((item) => (
                <li key={`${item.url}-${item.label}`}>
                  <Link
                    aria-current={pathname === item.url ? "page" : undefined}
                    className="block rounded-xl px-4 py-3 font-bold transition-colors hover:bg-overlay aria-[current=page]:bg-accent/8 aria-[current=page]:text-accent"
                    href={item.url}
                    onClick={() => setOpenForPath(null)}
                    rel={item.newTab ? "noreferrer" : undefined}
                    target={item.newTab ? "_blank" : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t pt-3">
              <Link className="rounded-xl bg-brand-ink px-3 py-3 text-center text-sm font-bold text-background" href={userName ? "/profile" : "/auth"} onClick={() => setOpenForPath(null)}>حساب کاربری</Link>
              <Link className="rounded-xl bg-accent px-3 py-3 text-center text-sm font-bold text-background" href="/cart" onClick={() => setOpenForPath(null)}>سبد خرید</Link>
            </div>
          </div>
        </>
      ) : null}
    </header>
  );
}
