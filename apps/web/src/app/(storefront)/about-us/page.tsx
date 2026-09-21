import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/about-us" },
  description: "با رویکرد کلاهت‌باکس برای انتخاب شفاف کلاه، موجودی واقعی و خرید تکی یا تعدادی آشنا شوید.",
  title: "درباره ما",
};

export { AboutPage as default } from "@/modules/content";
