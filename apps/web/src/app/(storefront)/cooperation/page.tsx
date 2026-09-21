import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/cooperation" },
  description: "ثبت درخواست همکاری تأمین‌کنندگان با کلاهت‌باکس.",
  title: "همکاری با ما",
};

export { CooperationPage as default } from "@/modules/inquiries";
