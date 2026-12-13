import { fallbackNavigation } from "@/shared/lib";

import type { NavigationItem } from "./_navigation.types";

const allowedNavigationPaths = new Set<string>([
  ...fallbackNavigation.map((item) => item.url),
  "/cooperation",
]);

const customOrderUrl = "/custom-order";
const customOrderItem: NavigationItem = {
  label: "سفارش اختصاصی",
  newTab: false,
  url: customOrderUrl,
};

/** The custom order is always offered, right after the shop, even when the CMS list leaves it out. */
function withCustomOrder(items: NavigationItem[]): NavigationItem[] {
  if (items.some((item) => item.url === customOrderUrl)) return items;
  const shopIndex = items.findIndex((item) => item.url === "/shop");

  return shopIndex === -1
    ? [customOrderItem, ...items]
    : [...items.slice(0, shopIndex + 1), customOrderItem, ...items.slice(shopIndex + 1)];
}

/**
 * Keeps the CMS navigation items the storefront routes support, falling back to the static
 * navigation when none is left, and always offers the custom order.
 */
export function headerNavigation(
  navigation: readonly NavigationItem[],
): NavigationItem[] {
  const allowed = navigation.filter((item) =>
    allowedNavigationPaths.has(item.url),
  );

  return withCustomOrder(allowed.length > 0 ? allowed : [...fallbackNavigation]);
}

const desktopNavigationPaths = new Set<string>(["/blogs", "/custom-order", "/shop"]);

/** The desktop header keeps the shop, the custom order and the magazine; the drawer and the footer list every item. */
export function desktopNavigation(
  items: readonly NavigationItem[],
): NavigationItem[] {
  return items.filter((item) => desktopNavigationPaths.has(item.url));
}
