import {
  defaultStoreName,
  siteAssets,
  storeDescription,
} from "@/shared/config/site";
import { webEnv } from "@/shared/lib/env.server";
import "@/styles/globals.css";

import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  description: storeDescription,
  icons: { icon: siteAssets.logo },
  metadataBase: new URL(webEnv.siteUrl),
  openGraph: {
    description: storeDescription,
    locale: "fa_IR",
    siteName: defaultStoreName,
    title: `${defaultStoreName} | فروشگاه تخصصی کلاه`,
    type: "website",
  },
  title: {
    default: `${defaultStoreName} | فروشگاه تخصصی کلاه`,
    template: `%s | ${defaultStoreName}`,
  },
  twitter: {
    card: "summary",
    description: storeDescription,
    title: `${defaultStoreName} | فروشگاه تخصصی کلاه`,
  },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: "#191f67",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html dir="rtl" lang="fa-IR">
      <body className="min-h-dvh overflow-x-clip bg-background text-foreground">{children}</body>
    </html>
  );
}
