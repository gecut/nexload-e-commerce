import type { SeoSite } from "@nexload-sdk/seo";

import { socialProfileUrls } from "@/modules/contact-channels/features";
import { getSeoSite } from "@/shared/lib/server";

import { getSiteChrome } from "./cms-reads.service.server";

// Lives above `shared/lib`, which cannot read the CMS chrome. Only the product and article JSON-LD call it, for the organization
// `sameAs`; metadata, robots and sitemap use `getSeoSite`. `getSiteChrome` is cached, so these callers add no uncached read.
export async function getStorefrontSeoSite(): Promise<SeoSite> {
  const { contactChannels } = await getSiteChrome();

  return getSeoSite(socialProfileUrls(contactChannels));
}
