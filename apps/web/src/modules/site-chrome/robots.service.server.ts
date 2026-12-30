import type { MetadataRoute } from "next";

import { connection } from "next/server";

import { getSeoSite } from "@/shared/lib/server";
import { createRobots } from "@nexload-sdk/seo/next";

export async function generateRobots(): Promise<MetadataRoute.Robots> {
  // Read when it is asked for: the address of the shop is known to the running server, not to every build.
  await connection();

  return createRobots({
    disallow: [
      "/api/",
      "/auth",
      "/cart",
      "/checkout",
      "/payment",
      "/preview/",
      "/profile",
    ],
    site: await getSeoSite(),
  });
}
