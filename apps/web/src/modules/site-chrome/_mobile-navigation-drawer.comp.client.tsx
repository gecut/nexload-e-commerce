"use client";

import type { MouseEvent } from "react";

import { CloseButton } from "@heroui/react";
import { CloseCircle } from "@solar-icons/react-perf/category/ui/Linear";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { CLOSE_MENU_LABEL, Drawer, DrawerSide } from "@/shared/ui";

import type { HeaderCategory, NavigationItem } from "./_navigation.types";

import { MobileNavigationBody } from "./_mobile-navigation-body.comp";

type MobileNavigationDrawerProps = {
  categories: HeaderCategory[];
  logo: string;
  navigation: NavigationItem[];
  onClose: (options?: { isNavigating?: boolean }) => void;
  onOpen: () => void;
  open: boolean;
  storeName: string;
  userName: string | null;
};

export function MobileNavigationDrawer({
  categories,
  logo,
  navigation,
  onClose,
  onOpen,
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
      contentClassName="flex flex-col flex-1 px-3 py-4 overflow-y-auto overscroll-contain"
      // A swipe from the edge opens the drawer; it only works when the overlay opens with it.
      onOpenChange={(nextOpen) => (nextOpen ? onOpen() : onClose())}
      open={open}
      side="right"
      // Swipe to open only from the edge of the header's first row (and the top banner above it
      // while it shows), over its 1rem padding: a full-height strip took taps and horizontal swipes
      // from cards and carousels on that edge.
      swipeAreaClassName="z-header fixed inset-s-0 top-0 h-header-row-with-banner w-4 touch-pan-y md:hidden"
    >
      {/* Flat: spacing, not a hairline, sets the drawer head apart (spec §1.3). */}
      <header className="-mx-3 -mt-4 mb-4 flex items-center justify-between px-6 py-2">
        <Link
          className="min-h-control flex items-center gap-2.5 select-none"
          data-base-ui-swipe-ignore
          href="/"
          onClick={(e) => handleNavigate("/", e)}
        >
          <Image alt="" height={32} src={logo} unoptimized width={32} />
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
              className="text-muted pointer-fine:hover:text-foreground pointer-fine:hover:bg-surface-secondary rounded-soft size-control duration-fast ease-standard grid cursor-pointer place-items-center transition-transform active:scale-[0.97] motion-reduce:active:scale-100"
            >
              <CloseCircle className="size-6" />
            </CloseButton>
          }
        />
      </header>

      <MobileNavigationBody
        categories={categories}
        navigation={navigation}
        onNavigate={handleNavigate}
        pathname={pathname}
        userName={userName}
      />
    </DrawerSide>
  );
}
