import { webEnv } from "@/shared/lib/env.server";

import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      allow: "/",
      disallow: [
        "/api/",
        "/auth",
        "/cart",
        "/checkout",
        "/payment",
        "/profile",
      ],
      userAgent: "*",
    },
    sitemap: new URL("/sitemap.xml", webEnv.siteUrl).toString(),
  };
}
