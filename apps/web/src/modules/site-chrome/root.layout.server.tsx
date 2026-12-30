import type { Metadata, Viewport } from "next";

import { shopIdentity } from "@repo/contracts/shop-identity";
import { Vazirmatn } from "next/font/google";

import { BRAND_NAME, storeDescription, storeTitle } from "@/shared/lib";
import "@/styles/globals.css";
import { clientEnv, webEnv } from "@/shared/lib/server";

import { AnalyticsScript } from "./_analytics-script.comp.client";

const vazirmatn = Vazirmatn({
  display: "swap",
  // The Latin file still comes when a page needs it, after what the first paint waits for.
  subsets: ["arabic"],
  variable: "--font-vazirmatn",
});

export const rootLayoutMetadata: Metadata = {
  description: storeDescription,
  icons: {
    apple: "/apple-touch-icon.png",
    icon: [
      { sizes: "any", url: "/favicon.ico" },
      { type: "image/svg+xml", url: "/icon.svg" },
    ],
  },
  metadataBase: new URL(webEnv.siteUrl),
  openGraph: {
    description: storeDescription,
    locale: "fa_IR",
    siteName: BRAND_NAME,
    title: storeTitle,
    type: "website",
  },
  title: {
    default: storeTitle,
    template: `%s | ${BRAND_NAME}`,
  },
  twitter: {
    card: "summary",
    description: storeDescription,
    title: storeTitle,
  },
};

export const rootLayoutViewport: Viewport = {
  colorScheme: "light",
  // The brand navy (--brand) for the first paint, when the top banner or the
  // home hero holds the top; the header then keeps it in step with the screen (useBrowserThemeColor).
  themeColor: shopIdentity.colors.brand,
  viewportFit: "cover",
};

export function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      className={`${vazirmatn.variable} light overflow-x-clip`}
      // The page scrolls smoothly to an anchor; Next.js needs the mark to jump to the top on a navigation.
      data-scroll-behavior="smooth"
      data-theme="light"
      dir="rtl"
      lang="fa-IR"
    >
      <body className="bg-background text-foreground min-h-svh overflow-x-clip font-sans">
        {children}
        <AnalyticsScript settings={clientEnv.analytics} />
      </body>
    </html>
  );
}
