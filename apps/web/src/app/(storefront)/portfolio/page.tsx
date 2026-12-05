import type { Metadata } from "next";

import { BRAND_NAME } from "@/shared/config/labels";

export const metadata: Metadata = {
  alternates: { canonical: "/portfolio" },
  description: `گالری تصویری ${BRAND_NAME} برای دیدن مدل‌ها و استایل‌های واقعی کلاه.`,
  title: "نمونه‌کارها",
};

export { PortfolioPage as default } from "@/modules/content";
