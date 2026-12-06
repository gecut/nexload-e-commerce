"use client";

import type { MouseEvent } from "react";

import { CloseButton } from "@heroui/react";
import { AltArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { CloseCircle as CloseIcon } from "@solar-icons/react-perf/category/ui/Linear";
import { UserCircle as UserIcon } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { CLOSE_MENU_LABEL, Drawer, DrawerSide, StaticImage } from "@/shared/ui";

import type { HeaderCategory, NavigationItem } from "./_navigation.types";

import { HeaderSearch } from "./_header-search.comp";
import { MobileNavigationLinks } from "./_mobile-navigation-links.comp";

type MobileNavigationDrawerProps = {
  categories: HeaderCategory[];
  logo: string;
  navigation: NavigationItem[];
  onClose: (options?: { isNavigating?: boolean }) => void;
  open: boolean;
  storeName: string;
  userName: string | null;
};

export function MobileNavigationDrawer({
  categories,
  logo,
  navigation,
  onClose,
  open,
  storeName,
  userName,
}: MobileNavigationDrawerProps) {
  const pathname = usePathname();
  const router = useRouter();

  function handleNavigate(
    url: string,
    event?: MouseEvent<HTMLAnchorElement>,
    isExternal?: boolean,
  ) {
    if (isExternal) {
      onClose();

      return;
    }
    if (url === pathname) {
      onClose();

      return;
    }
    event?.preventDefault();
    onClose({ isNavigating: true });
    router.push(url);
  }

  return (
    <DrawerSide
      contentClassName="flex flex-col flex-1 p-4 overflow-y-auto overscroll-contain"
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      open={open}
      side="right"
    >
      {/* 1. Header: Logo + Name + Close Button */}
      <header className="border-border/60 -mx-4 -mt-4 mb-2 flex items-center justify-between border-b px-4 py-3.5">
        <Link
          className="flex min-h-control-sm items-center gap-2.5 select-none"
          data-base-ui-swipe-ignore
          href="/"
          onClick={(e) => handleNavigate("/", e)}
        >
          <StaticImage
            alt={storeName}
            className="size-8 object-contain"
            height={32}
            src={logo}
            width={32}
          />
          <span className="text-foreground type-body font-semibold tracking-tight">
            {storeName}
          </span>
        </Link>
        <Drawer.Close
          data-base-ui-swipe-ignore
          nativeButton
          render={
            <CloseButton
              aria-label={CLOSE_MENU_LABEL}
              className="text-muted hover:text-foreground hover:bg-surface-secondary grid size-control-sm place-items-center rounded-control transition-colors cursor-pointer"
            >
              <CloseIcon className="size-6" />
            </CloseButton>
          }
        />
      </header>

      {/* 2. Navigation Items with Solar Icons */}
      <MobileNavigationLinks
        navigation={navigation}
        onNavigate={handleNavigate}
        pathname={pathname}
      />

      {categories.length > 0 ? (
        <nav
          aria-label="دسته‌بندی‌ها"
          className="mt-4 min-w-0"
          data-base-ui-swipe-ignore
        >
          <p className="text-muted type-label px-3.5 pb-1 font-semibold">
            دسته‌بندی‌ها
          </p>
          <ul className="grid gap-1">
            {categories.map((category) => {
              const url = `/shop/c/${category.slug}`;

              return (
                <li key={category.id}>
                  <Link
                    aria-current={pathname === url ? "page" : undefined}
                    className="text-foreground hover:bg-surface-secondary min-h-control-sm flex min-w-0 items-center rounded-card px-3.5 type-body transition-colors select-none aria-[current=page]:text-accent"
                    data-base-ui-swipe-ignore
                    href={url}
                    onClick={(e) => handleNavigate(url, e)}
                  >
                    <span className="truncate">{category.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}

      {/* 3. Spacer */}
      <div className="min-h-6 flex-1" />

      {/* Bottom Stack: Search + User Card + Footer */}
      <div className="grid gap-2.5 pt-4">
        {/* 4. Search: the same GET form as the desktop header */}
        <div className="min-w-0" data-base-ui-swipe-ignore>
          <HeaderSearch />
        </div>

        {/* 5. User Status Card */}
        {userName ? (
          <Link
            className="border-border/80 bg-surface-secondary/50 hover:bg-surface-secondary/90 group flex min-w-0 items-center gap-3 rounded-card border p-3 transition-colors"
            data-base-ui-swipe-ignore
            href="/profile"
            onClick={(e) => handleNavigate("/profile", e)}
          >
            <div className="bg-accent/10 text-accent grid size-10 shrink-0 place-items-center rounded-control">
              <UserIcon className="size-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-foreground truncate type-body font-semibold">
                {userName}
              </p>
              <p className="text-muted truncate type-caption">
                مشاهده و مدیریت حساب کاربری
              </p>
            </div>
            <ArrowLeftIcon className="text-muted group-hover:text-accent size-4 shrink-0 transition-colors" />
          </Link>
        ) : (
          <Link
            className="border-border/80 bg-surface-secondary/50 hover:bg-surface-secondary/90 group flex min-w-0 items-center gap-3 rounded-card border p-3 transition-colors"
            data-base-ui-swipe-ignore
            href="/auth"
            onClick={(e) => handleNavigate("/auth", e)}
          >
            <div className="bg-accent text-accent-foreground grid size-10 shrink-0 place-items-center rounded-control shadow-surface">
              <UserIcon className="size-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-foreground truncate type-body font-semibold">
                ورود به حساب کاربری
              </p>
              <p className="text-muted truncate type-caption">
                جهت پیگیری سفارش‌ها و خریدهای شما
              </p>
            </div>
            <ArrowLeftIcon className="text-muted group-hover:text-accent size-4 shrink-0 transition-colors" />
          </Link>
        )}

        {/* 6. Footer Signature */}
        <div className="flex items-center justify-center pt-2 text-center select-none">
          <span className="text-muted type-label tracking-wider">
            Powered by GecutWeb
          </span>
        </div>
      </div>
    </DrawerSide>
  );
}

