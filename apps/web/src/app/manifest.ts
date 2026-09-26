import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    background_color: "#f7f9fc",
    description: "فروشگاه تخصصی کلاه با خرید تکی و قیمت‌گذاری شفاف برای تعداد بالاتر.",
    dir: "rtl",
    display: "standalone",
    icons: [{ sizes: "192x192", src: "/icon-192.png", type: "image/png", }],
    lang: "fa-IR",
    name: "کلاهت‌باکس | فروشگاه تخصصی کلاه",
    short_name: "کلاهت‌باکس",
    start_url: "/",
    theme_color: "#191f67",
  };
}
