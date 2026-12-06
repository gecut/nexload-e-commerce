import type { Metadata } from "next";

import { BRAND_NAME } from "@/shared/lib";

export const contactRouteMetadata: Metadata = {
  alternates: { canonical: "/contact" },
  description: `برای پرسش درباره محصولات، سفارش‌ها و خدمات ${BRAND_NAME} پیام خود را ثبت کنید.`,
  title: "تماس با ما",
};

export const cooperationRouteMetadata: Metadata = {
  alternates: { canonical: "/cooperation" },
  description: `ثبت درخواست همکاری تأمین‌کنندگان با ${BRAND_NAME}.`,
  title: "همکاری با ما",
};
