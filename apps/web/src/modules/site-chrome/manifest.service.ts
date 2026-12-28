import type { MetadataRoute } from "next";

import { shopIdentity } from "@repo/contracts/shop-identity";

import { BRAND_NAME, storeDescription, storeTitle } from "@/shared/lib";

export function generateWebManifest(): MetadataRoute.Manifest {
  return {
    background_color: "#ffffff",
    description: storeDescription,
    dir: "rtl",
    display: "standalone",
    icons: [
      { sizes: "192x192", src: "/icon-192.png", type: "image/png" },
      { sizes: "512x512", src: "/icon-512.png", type: "image/png" },
      {
        purpose: "maskable",
        sizes: "192x192",
        src: "/icon-192-maskable.png",
        type: "image/png",
      },
      {
        purpose: "maskable",
        sizes: "512x512",
        src: "/icon-512-maskable.png",
        type: "image/png",
      },
      { sizes: "any", src: "/icon.svg", type: "image/svg+xml" },
    ],
    lang: "fa-IR",
    name: storeTitle,
    short_name: BRAND_NAME,
    start_url: "/",
    theme_color: shopIdentity.colors.brand,
  };
}
