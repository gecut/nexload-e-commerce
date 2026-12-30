"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect } from "react";

import {
  type AnalyticsSettings,
  cleanBeforeSend,
  isUntrackedPath,
  startAnalytics,
  stopAnalytics,
} from "@/shared/lib/client";

export type AnalyticsScriptSettings = AnalyticsSettings;

/** The tracker finds its hook on `window` under this name. */
const beforeSendName = "cleanShopStatistics";

/** What the tag of the Umami script needs, or null on a page that is not counted. It waits for the path of the page. */
export function useSiteChromeAnalyticsScript({ scriptUrl, websiteId }: AnalyticsScriptSettings) {
  const pathname = usePathname();

  // `next/script` adds its tag in an effect, and layout effects run first: the script never loads without its hook.
  useLayoutEffect(() => {
    Object.assign(window, { [beforeSendName]: cleanBeforeSend });
  }, []);

  // Staff look at a draft there. After a move inside the site the hook still refuses that page.
  if (isUntrackedPath(pathname)) return null;

  return {
    "data-before-send": beforeSendName,
    "data-do-not-track": "true",
    // A new filter or search is the same page: the query never leaves the browser.
    "data-exclude-hash": "true",
    "data-exclude-search": "true",
    "data-website-id": websiteId,
    onError: stopAnalytics,
    onReady: startAnalytics,
    src: scriptUrl,
    strategy: "afterInteractive" as const,
  };
}
