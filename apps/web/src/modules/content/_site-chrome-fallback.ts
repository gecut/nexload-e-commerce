import { BRAND_NAME } from "@/shared/config/labels";
import { fallbackNavigation } from "@/shared/config/site";

import type { SiteChrome } from "./content-types";

/** The chrome without CMS data: shown when the CMS fails and while the real chrome streams in. */
export const fallbackSiteChrome: SiteChrome = {
  categories: [],
  legalLinks: [],
  navigation: [...fallbackNavigation],
  storeName: BRAND_NAME,
  supportEmail: null,
  supportPhone: null,
  trust: { enamad: null, samandehi: null },
};
