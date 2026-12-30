"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { PathnameBoundary } from "@/shared/ui";

const links = [
  ["نمای کلی", "/profile"],
  ["سفارش‌ها", "/profile/orders"],
  ["نشانی‌ها", "/profile/addresses"],
  ["علاقه‌مندی‌ها", "/profile/wish-list"],
  ["اعلان‌ها", "/profile/notifications"],
] as const;

/** The sections of the account, with the current one in accent. */
function ProfileNavigation({ pathname }: { pathname: string | null }) {
  const navRef = useRef<HTMLElement>(null);

  // On a phone the sections are wider than the screen, so the current one is brought to the middle of the row.
  // Only the row scrolls: `scrollIntoView` could move the page too. The distance is physical, so it holds in RTL.
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector('[aria-current="page"]');

    if (!nav || !current) return;
    const row = nav.getBoundingClientRect();
    const link = current.getBoundingClientRect();

    nav.scrollBy({ left: link.left + link.width / 2 - (row.left + row.width / 2) });
  }, [pathname]);

  return (
    <nav
      ref={navRef}
      aria-label="بخش‌های حساب"
      className="hide-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1 lg:mx-0 lg:grid lg:overflow-visible lg:px-0"
    >
      {links.map(([label, href]) => {
        const isActive = pathname === href || (href !== "/profile" && pathname?.startsWith(`${href}/`));

        return (
          <Link
            key={href}
            aria-current={isActive ? "page" : undefined}
            className={`type-body min-h-control duration-fast ease-standard rounded-soft flex shrink-0 items-center px-4 font-semibold transition-colors ${
              isActive
                ? "bg-accent text-accent-foreground"
                : "text-muted bg-surface-secondary pointer-fine:hover:bg-surface-secondary pointer-fine:hover:text-foreground lg:bg-transparent"
            }`}
            href={href}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function ProfileShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="pb-section pt-header-clear">
      <div className="site-container grid grid-cols-1 items-start gap-6 lg:grid-cols-[15rem_1fr] lg:gap-10">
        {/* Flat: the account nav stands on the white page; the current section is the one accent fill. */}
        <aside className="grid gap-3 lg:sticky lg:top-header-sticky">
          <p className="type-caption text-muted hidden font-semibold lg:block">
            حساب کاربری
          </p>
          <PathnameBoundary>{(pathname) => <ProfileNavigation pathname={pathname} />}</PathnameBoundary>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
