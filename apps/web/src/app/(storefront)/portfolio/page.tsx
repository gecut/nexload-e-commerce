import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/portfolio" },
  description: "گالری تصویری کلاهت‌باکس برای دیدن مدل‌ها و استایل‌های واقعی کلاه.",
  title: "نمونه‌کارها",
};

export { PortfolioPage as default } from "@/modules/content";
