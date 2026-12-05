import { defaultStoreName, fallbackNavigation } from "@/shared/config/site";

import type { SiteChrome } from "./content-types";

/** The chrome without CMS data: shown when the CMS fails and while the real chrome streams in. */
export const fallbackSiteChrome: SiteChrome = {
  legalLinks: [],
  navigation: [...fallbackNavigation],
  storeName: defaultStoreName,
  supportEmail: null,
  supportPhone: null,
  trust: { enamad: null, samandehi: null },
};
