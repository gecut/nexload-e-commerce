import { BRAND_NAME, fallbackNavigation } from "@/shared/lib";

import type { SiteChrome } from "./site-chrome.types";

/** The chrome without CMS data: shown when the CMS fails and while the real chrome streams in. */
export const fallbackSiteChrome: SiteChrome = {
  bannerText: null,
  categories: [],
  contactChannels: [],
  legalLinks: [],
  navigation: [...fallbackNavigation],
  productPage: { careGuide: [], purchaseNotes: [] },
  storeName: BRAND_NAME,
  trust: { enamad: null, samandehi: null },
};
