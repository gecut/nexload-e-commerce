import { Vazirmatn } from "next/font/google";

import {
  defaultStoreName,
  storeDescription,
} from "@/shared/config/site";
import { webEnv } from "@/shared/lib/env.server";
import "@/styles/globals.css";

import type { Metadata, Viewport } from "next";

const vazirmatn = Vazirmatn({
  display: "swap",
  subsets: ["arabic", "latin"],
  variable: "--font-vazirmatn",
});

export const metadata: Metadata = {
  description: storeDescription,
  icons: { icon: "/favicon.ico" },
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
  colorScheme: "light",
  themeColor: "#191f67",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html className={`${vazirmatn.variable} light overflow-x-clip`} data-theme="light" dir="rtl" lang="fa-IR">
      <body className="min-h-svh overflow-x-clip bg-background font-sans text-foreground">{children}</body>
    </html>
  );
}
