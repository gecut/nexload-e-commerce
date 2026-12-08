import { BRAND_NAME, fallbackNavigation } from "@/shared/lib";

import type { SiteChrome } from "./site-chrome.types";

/** The chrome without CMS data: shown when the CMS fails and while the real chrome streams in. */
export const fallbackSiteChrome: SiteChrome = {
  categories: [],
  legalLinks: [],
  navigation: [...fallbackNavigation],
  productPage: { careGuide: [], purchaseNotes: [] },
  storeName: BRAND_NAME,
  supportEmail: null,
  supportPhone: null,
  trust: { enamad: null, samandehi: null },
};
