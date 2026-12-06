import type { Metadata } from "next";

import { BRAND_NAME } from "@/shared/lib";

export const aboutRouteMetadata: Metadata = {
  alternates: { canonical: "/about-us" },
  description: `با رویکرد ${BRAND_NAME} برای انتخاب شفاف کلاه، موجودی واقعی و خرید تکی یا تعدادی آشنا شوید.`,
  title: "درباره ما",
};

export const portfolioRouteMetadata: Metadata = {
  alternates: { canonical: "/portfolio" },
  description: `گالری تصویری ${BRAND_NAME} برای دیدن مدل‌ها و استایل‌های واقعی کلاه.`,
  title: "نمونه‌کارها",
};
