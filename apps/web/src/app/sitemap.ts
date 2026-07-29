import { webEnv } from "@/shared/lib/env.server";

import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { lastModified: new Date(), url: webEnv.siteUrl },
    { lastModified: new Date(), url: new URL("/shop", webEnv.siteUrl).toString() },
  ];
}
