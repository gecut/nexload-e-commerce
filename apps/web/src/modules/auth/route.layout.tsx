import type { Metadata } from "next";

import { BRAND_NAME } from "@/shared/lib";
import { PersianLocaleProvider } from "@/shared/ui";

export const authRouteMetadata: Metadata = {
  robots: { follow: false, index: false },
  // A plain string here would stop the root template for the pages below, so the layout carries its own;
  // the root template still wraps this default.
  title: {
    default: "ورود یا ثبت‌نام",
    template: `%s | ${BRAND_NAME}`,
  },
};

export function AuthRouteLayout({ children }: { children: React.ReactNode }) {
  return <PersianLocaleProvider>{children}</PersianLocaleProvider>;
}
