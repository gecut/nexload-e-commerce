import type { MetadataRoute } from "next";

import { BRAND_NAME } from "@/shared/lib";

export function generateWebManifest(): MetadataRoute.Manifest {
  return {
    background_color: "#f7f9fc",
    description:
      "فروشگاه تخصصی کلاه با خرید تکی و قیمت‌گذاری شفاف برای تعداد بالاتر.",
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
    name: `${BRAND_NAME} | فروشگاه تخصصی کلاه`,
    short_name: BRAND_NAME,
    start_url: "/",
    theme_color: "#191f67",
  };
}
