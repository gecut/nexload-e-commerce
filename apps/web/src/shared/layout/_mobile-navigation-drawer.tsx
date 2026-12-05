"use client";

import type { ComponentType, MouseEvent } from "react";

import { CloseButton } from "@heroui/react";
import { cn } from "@heroui/styles";
import { AltArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { House as HomeIcon } from "@solar-icons/react-perf/category/building/Linear";
import { Phone as PhoneIcon } from "@solar-icons/react-perf/category/call/Linear";
import { HandShake as HandshakeIcon } from "@solar-icons/react-perf/category/hands/Linear";
import { DocumentText as BlogIcon } from "@solar-icons/react-perf/category/notes/Linear";
import { Magnifer as SearchIcon } from "@solar-icons/react-perf/category/search/Linear";
import { Bag as ShopIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import { CloseCircle as CloseIcon } from "@solar-icons/react-perf/category/ui/Linear";
import {
  UsersGroupTwoRounded as AboutIcon,
  UserCircle as UserIcon,
} from "@solar-icons/react-perf/category/users/Linear";
import { Gallery as PortfolioIcon } from "@solar-icons/react-perf/category/video/Linear";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { Drawer, DrawerSide } from "@/shared/ui/drawer";
import { StaticImage as Image } from "@/shared/ui/static-image";

import type { NavigationItem } from "./_navigation-types";

type MobileNavigationDrawerProps = {
  logo: string;
  navigation: NavigationItem[];
  onClose: (options?: { isNavigating?: boolean }) => void;
  open: boolean;
  storeName: string;
  userName: string | null;
};

function getNavigationIcon(url: string): ComponentType<{ className?: string }> {
  if (url === "/") return HomeIcon;
  if (url.startsWith("/shop")) return ShopIcon;
  if (url.startsWith("/blogs")) return BlogIcon;
  if (url.startsWith("/portfolio")) return PortfolioIcon;
  if (url.startsWith("/about-us")) return AboutIcon;
  if (url.startsWith("/contact")) return PhoneIcon;
  if (url.startsWith("/cooperation")) return HandshakeIcon;

  return BlogIcon;
}

export function MobileNavigationDrawer({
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
          <Image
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
              aria-label="بستن منو"
              className="text-muted hover:text-foreground hover:bg-surface-secondary grid size-control-sm place-items-center rounded-control transition-colors cursor-pointer"
            >
              <CloseIcon className="size-6" />
            </CloseButton>
          }
        />
      </header>

      {/* 2. Navigation Items with Solar Icons */}
      <nav
        aria-label="ناوبری موبایل"
        className="mt-2"
        data-base-ui-swipe-ignore
      >
        <ul className="grid gap-1">
          {navigation.map((item) => {
            const isCurrent =
              item.url === "/"
                ? pathname === "/"
                : pathname === item.url || pathname.startsWith(`${item.url}/`);
            const Icon = getNavigationIcon(item.url);

            return (
              <li key={`${item.url}-${item.label}`}>
                <Link
                  aria-current={isCurrent ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3.5 rounded-card px-3.5 py-3 type-body font-semibold transition-colors select-none",
                    isCurrent
                      ? "bg-accent/10 text-accent font-semibold shadow-surface"
                      : "text-foreground hover:bg-surface-secondary hover:text-foreground",
                  )}
                  data-base-ui-swipe-ignore
                  href={item.url}
                  onClick={(e) => handleNavigate(item.url, e, item.newTab)}
                  rel={item.newTab ? "noreferrer" : undefined}
                  target={item.newTab ? "_blank" : undefined}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-control transition-colors",
                      isCurrent
                        ? "bg-accent/15 text-accent"
                        : "bg-surface-secondary text-muted",
                    )}
                  >
                    <Icon className="size-4.5" />
                  </span>
                  <span className="flex-1 truncate">{item.label}</span>
                  <ArrowLeftIcon
                    aria-hidden="true"
                    className={cn(
                      "size-4 shrink-0 transition-colors",
                      isCurrent ? "text-accent" : "text-muted",
                    )}
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* 3. Spacer */}
      <div className="min-h-6 flex-1" />

      {/* Bottom Stack: Search Trigger + User Card + Footer */}
      <div className="grid gap-2.5 pt-4">
        {/* 4. Search Trigger Bar */}
        <Link
          className="border-border/80 bg-surface-secondary/60 hover:bg-surface-secondary hover:border-border text-muted hover:text-foreground group flex min-w-0 items-center gap-2.5 rounded-card border px-3.5 py-3 transition-colors select-none"
          data-base-ui-swipe-ignore
          href="/shop"
          onClick={(e) => handleNavigate("/shop", e)}
        >
          <SearchIcon className="text-muted group-hover:text-accent size-4.5 shrink-0 transition-colors" />
          <span className="truncate type-label font-semibold">
            جستجو در محصولات...
          </span>
        </Link>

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

