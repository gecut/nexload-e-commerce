import type { MouseEvent } from "react";

import { buttonVariants, cn } from "@heroui/styles";
import { AltArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { UserCircle } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";

import type { HeaderCategory, NavigationItem } from "./_navigation.types";

import { MobileNavigationLinks } from "./_mobile-navigation-links.comp";

export type MobileNavigationBodyProps = {
  categories: HeaderCategory[];
  navigation: NavigationItem[];
  onNavigate: (
    url: string,
    event?: MouseEvent<HTMLAnchorElement>,
    isExternal?: boolean,
  ) => void;
  pathname: string | null;
  userName: string | null;
};

const pressClassName =
  "transition-transform duration-fast ease-standard select-none active:scale-[0.98] motion-reduce:active:scale-100";

/**
 * Everything under the drawer's head, in the shopper's order: the account, the pages as icon rows,
 * then the categories, low in the list and compact: equal-width text tiles in two columns with the
 * system corner (`rounded-soft`), no photos. Search is not
 * here: the header always shows it.
 *
 * The rows and tiles opt out of the drawer's swipe-to-close, so a tap never turns into a drag.
 */
export function MobileNavigationBody({
  categories,
  navigation,
  onNavigate,
  pathname,
  userName,
}: MobileNavigationBodyProps) {
  const accountUrl = userName ? "/profile" : "/auth";

  return (
    <div className="flex flex-1 flex-col gap-5">
      {/* A guest gets the one primary action of the drawer; a member gets a quiet row to the account. */}
      {userName ? (
        <Link
          className={`${pressClassName} text-foreground type-body min-h-control rounded-soft pointer-fine:hover:bg-surface-secondary flex items-center gap-3 px-3 font-semibold`}
          data-base-ui-swipe-ignore
          href={accountUrl}
          onClick={(event) => onNavigate(accountUrl, event)}
        >
          <UserCircle aria-hidden="true" className="text-muted size-6 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{userName}</span>
          <AltArrowLeft
            aria-hidden="true"
            className="text-muted size-4 shrink-0"
          />
        </Link>
      ) : (
        <Link
          className={buttonVariants({
            className: `${pressClassName} w-full`,
            size: "lg",
            variant: "primary",
          })}
          data-base-ui-swipe-ignore
          href={accountUrl}
          onClick={(event) => onNavigate(accountUrl, event)}
        >
          <UserCircle aria-hidden="true" className="size-6 shrink-0" />
          ورود یا ثبت‌نام
        </Link>
      )}

      <MobileNavigationLinks
        navigation={navigation}
        onNavigate={onNavigate}
        pathname={pathname}
      />

      {categories.length > 0 ? (
        <nav aria-label="دسته‌ها" className="flex flex-col gap-2 px-3" data-base-ui-swipe-ignore>
          <h2 className="text-muted type-label">دسته‌ها</h2>
          <ul className="grid grid-cols-2 gap-2">
            {categories.map((category) => {
              const href = `/shop/c/${category.slug}`;
              const isCurrent = href === pathname;

              return (
                <li key={category.id}>
                  <Link
                    aria-current={isCurrent ? "page" : undefined}
                    className={cn(
                      pressClassName,
                      "type-caption min-h-control-sm rounded-soft flex w-full items-center justify-center px-2 font-normal",
                      isCurrent
                        ? "bg-accent-soft text-accent"
                        : "bg-surface-secondary text-foreground pointer-fine:hover:bg-surface-tertiary",
                    )}
                    href={href}
                    onClick={(event) => onNavigate(href, event)}
                  >
                    <span className="truncate">{category.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}

      <p className="text-muted type-label mt-auto pt-2 text-center tracking-wider select-none">
        Powered by GecutWeb
      </p>
    </div>
  );
}
