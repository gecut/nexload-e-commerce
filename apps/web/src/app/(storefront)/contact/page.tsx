import type { Metadata } from "next";

import { BRAND_NAME } from "@/shared/config/labels";

export const metadata: Metadata = {
  alternates: { canonical: "/contact" },
  description: `برای پرسش درباره محصولات، سفارش‌ها و خدمات ${BRAND_NAME} پیام خود را ثبت کنید.`,
  title: "تماس با ما",
};

export { ContactPage as default } from "@/modules/inquiries";
