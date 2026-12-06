import type { ComponentType, MouseEvent } from "react";

import { cn } from "@heroui/styles";
import { AltArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { House as HomeIcon } from "@solar-icons/react-perf/category/building/Linear";
import { Phone as PhoneIcon } from "@solar-icons/react-perf/category/call/Linear";
import { HandShake as HandshakeIcon } from "@solar-icons/react-perf/category/hands/Linear";
import { DocumentText as BlogIcon } from "@solar-icons/react-perf/category/notes/Linear";
import { Bag as ShopIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import { UsersGroupTwoRounded as AboutIcon } from "@solar-icons/react-perf/category/users/Linear";
import { Gallery as PortfolioIcon } from "@solar-icons/react-perf/category/video/Linear";
import Link from "next/link";

import type { NavigationItem } from "./_navigation.types";

export type MobileNavigationLinksProps = {
  navigation: NavigationItem[];
  onNavigate: (
    url: string,
    event?: MouseEvent<HTMLAnchorElement>,
    isExternal?: boolean,
  ) => void;
  pathname: string;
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

export function MobileNavigationLinks({
  navigation,
  onNavigate,
  pathname,
}: MobileNavigationLinksProps) {
  return (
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
                onClick={(e) => onNavigate(item.url, e, item.newTab)}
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
  );
}
