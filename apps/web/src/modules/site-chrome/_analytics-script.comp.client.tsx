"use client";

import Script from "next/script";
import { Suspense } from "react";

import { type AnalyticsScriptSettings, useSiteChromeAnalyticsScript } from "./analytics-script.feature.client";

function TrackerScript(settings: AnalyticsScriptSettings) {
  const script = useSiteChromeAnalyticsScript(settings);

  return script ? <Script {...script} /> : null;
}

/** The Umami script of the shop. It waits in Suspense, because a page with an unknown parameter has no path yet. */
export function AnalyticsScript({ settings }: { settings: AnalyticsScriptSettings | null }) {
  if (settings === null) return null;

  return (
    <Suspense fallback={null}>
      <TrackerScript {...settings} />
    </Suspense>
  );
}
