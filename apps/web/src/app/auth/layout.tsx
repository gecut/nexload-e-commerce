import type { Metadata } from "next";

import { PersianLocaleProvider } from "@/shared/ui/persian-locale-provider";

export const metadata: Metadata = {
  robots: { follow: false, index: false, },
  title: "ورود یا ثبت‌نام",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <PersianLocaleProvider>{children}</PersianLocaleProvider>;
}
