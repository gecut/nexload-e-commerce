import type { Metadata } from "next";

import { BRAND_NAME } from "@/shared/config/labels";

export const metadata: Metadata = {
  alternates: { canonical: "/about-us" },
  description: `با رویکرد ${BRAND_NAME} برای انتخاب شفاف کلاه، موجودی واقعی و خرید تکی یا تعدادی آشنا شوید.`,
  title: "درباره ما",
};

export { AboutPage as default } from "@/modules/content";
