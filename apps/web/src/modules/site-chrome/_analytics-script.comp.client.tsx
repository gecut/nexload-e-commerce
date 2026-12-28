"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { Suspense, useLayoutEffect } from "react";

import {
  type AnalyticsSettings,
  cleanBeforeSend,
  isUntrackedPath,
  startAnalytics,
  stopAnalytics,
} from "@/shared/lib/client";

/** The tracker finds its hook on `window` under this name. */
const beforeSendName = "cleanShopStatistics";

function TrackerScript({ scriptUrl, websiteId }: AnalyticsSettings) {
  const pathname = usePathname();

  // `next/script` adds its tag in an effect, and layout effects run first: the script never loads without its hook.
  useLayoutEffect(() => {
    Object.assign(window, { [beforeSendName]: cleanBeforeSend });
  }, []);

  // Staff look at a draft there. After a move inside the site the hook still refuses that page.
  if (isUntrackedPath(pathname)) return null;

  return (
    <Script
      // A new filter or search is the same page: the query never leaves the browser.
      data-exclude-hash="true"
      data-exclude-search="true"
      data-before-send={beforeSendName}
      data-do-not-track="true"
      data-website-id={websiteId}
      onError={stopAnalytics}
      onReady={startAnalytics}
      src={scriptUrl}
      strategy="afterInteractive"
    />
  );
}

/** The Umami script of the shop. It waits in Suspense, because a page with an unknown parameter has no path yet. */
export function AnalyticsScript({ settings }: { settings: AnalyticsSettings | null }) {
  if (settings === null) return null;

  return (
    <Suspense fallback={null}>
      <TrackerScript {...settings} />
    </Suspense>
  );
}
