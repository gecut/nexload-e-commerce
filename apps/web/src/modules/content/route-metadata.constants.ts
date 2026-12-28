import type { Metadata } from "next";

import { BRAND_NAME } from "@/shared/lib";

export const aboutRouteMetadata: Metadata = {
  alternates: { canonical: "/about-us" },
  description: `با رویکرد ${BRAND_NAME} برای انتخاب شفاف، موجودی واقعی و خرید مطمئن آشنا شوید.`,
  title: "درباره ما",
};
