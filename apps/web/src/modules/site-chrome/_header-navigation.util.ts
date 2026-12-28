import { fallbackNavigation } from "@/shared/lib";

import type { NavigationItem } from "./_navigation.types";

const allowedNavigationPaths = new Set<string>([
  ...fallbackNavigation.map((item) => item.url),
  "/cooperation",
]);

/**
 * Keeps the CMS navigation items the storefront routes support, falling back to the static
 * navigation when none is left.
 */
export function headerNavigation(
  navigation: readonly NavigationItem[],
): NavigationItem[] {
  const allowed = navigation.filter((item) =>
    allowedNavigationPaths.has(item.url),
  );

  return allowed.length > 0 ? allowed : [...fallbackNavigation];
}

const desktopNavigationPaths = new Set<string>(["/blogs", "/shop"]);

/** The desktop header keeps the shop and the magazine; the drawer and the footer list every item. */
export function desktopNavigation(
  items: readonly NavigationItem[],
): NavigationItem[] {
  return items.filter((item) => desktopNavigationPaths.has(item.url));
}
