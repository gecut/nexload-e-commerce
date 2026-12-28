"use client";

import { useEffect, useEffectEvent } from "react";

import type { AnalyticsEvent } from "./_analytics-payload.util";

import { track } from "./analytics.service.client";

/**
 * Counts `event` once for each visit of the page that shows the component; null waits until there is something to count.
 * Later values of the event are the same visit. Coming back to the page is a new one.
 */
export function useVisitEvent(event: AnalyticsEvent | null): void {
  const send = useEffectEvent(() => {
    if (event !== null) track(event);
  });
  const isReady = event !== null;

  useEffect(() => {
    if (!isReady) return;
    // The timer lets the second effect run of the strict mode replace the first one instead of adding to it.
    const timer = setTimeout(() => send(), 0);

    return () => clearTimeout(timer);
  }, [isReady]);
}
