import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    background_color: "#fafafa",
    description: "فروشگاه نکسلود",
    dir: "rtl",
    display: "standalone",
    lang: "fa-IR",
    name: "فروشگاه نکسلود",
    short_name: "نکسلود",
    start_url: "/",
    theme_color: "#18181b",
  };
}
