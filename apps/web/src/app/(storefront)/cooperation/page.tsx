import type { Metadata } from "next";

import { BRAND_NAME } from "@/shared/config/labels";

export const metadata: Metadata = {
  alternates: { canonical: "/cooperation" },
  description: `ثبت درخواست همکاری تأمین‌کنندگان با ${BRAND_NAME}.`,
  title: "همکاری با ما",
};

export { CooperationPage as default } from "@/modules/inquiries";
