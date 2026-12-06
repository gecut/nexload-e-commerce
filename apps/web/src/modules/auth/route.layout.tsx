import type { Metadata } from "next";

import { PersianLocaleProvider } from "@/shared/ui";

export const authRouteMetadata: Metadata = {
  robots: { follow: false, index: false, },
  title: "ورود یا ثبت‌نام",
};

export function AuthRouteLayout({ children }: { children: React.ReactNode }) {
  return <PersianLocaleProvider>{children}</PersianLocaleProvider>;
}
