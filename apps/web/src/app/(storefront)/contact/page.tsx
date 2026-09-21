import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/contact" },
  description: "برای پرسش درباره محصولات، سفارش‌ها و خدمات کلاهت‌باکس پیام خود را ثبت کنید.",
  title: "تماس با ما",
};

export { ContactPage as default } from "@/modules/inquiries";
