import { fallbackNavigation } from "@/shared/config/site";

import type { NavigationItem } from "./_navigation-types";

const allowedNavigationPaths = new Set<string>([
  ...fallbackNavigation.map((item) => item.url),
  "/cooperation",
]);

/** Keeps the CMS navigation items the storefront routes support; falls back to the static navigation when none is left. */
export function headerNavigation(navigation: readonly NavigationItem[]): NavigationItem[] {
  const allowed = navigation.filter((item) => allowedNavigationPaths.has(item.url));

  return allowed.length > 0 ? allowed : [...fallbackNavigation];
}
