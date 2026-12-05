import type { Metadata, Viewport } from "next";

import { Vazirmatn } from "next/font/google";

import { BRAND_NAME } from "@/shared/config/labels";
import { storeDescription } from "@/shared/config/site";
import "@/styles/globals.css";
import { webEnv } from "@/shared/lib/env.server";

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
    siteName: BRAND_NAME,
    title: `${BRAND_NAME} | فروشگاه تخصصی کلاه`,
    type: "website",
  },
  title: {
    default: `${BRAND_NAME} | فروشگاه تخصصی کلاه`,
    template: `%s | ${BRAND_NAME}`,
  },
  twitter: {
    card: "summary",
    description: storeDescription,
    title: `${BRAND_NAME} | فروشگاه تخصصی کلاه`,
  },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#191f67",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      className={`${vazirmatn.variable} light overflow-x-clip`}
      data-theme="light"
      dir="rtl"
      lang="fa-IR"
    >
      <body className="bg-background text-foreground min-h-svh overflow-x-clip font-sans">
        {children}
      </body>
    </html>
  );
}
