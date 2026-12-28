export type AnalyticsSettings = { scriptUrl: string; websiteId: string };

/** Where the Umami script is and which website it counts for. Null turns statistics off: no script and no call. */
export function analyticsSettings(url: string | undefined, websiteId: string | undefined): AnalyticsSettings | null {
  if (!url || !websiteId) return null;

  return { scriptUrl: `${url.replace(/\/+$/, "")}/script.js`, websiteId };
}
