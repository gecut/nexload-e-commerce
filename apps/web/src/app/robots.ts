import type { MetadataRoute } from "next";

import { getSeoSite } from "@/shared/lib/seo.server";
import { createRobots } from "@nexload-sdk/seo/next";

export default async function robots(): Promise<MetadataRoute.Robots> {
  return createRobots({
    disallow: [
      "/api/",
      "/auth",
      "/cart",
      "/checkout",
      "/payment",
      "/profile",
    ],
    site: await getSeoSite(),
  });
}
