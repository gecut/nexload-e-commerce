import type { Metadata, Viewport } from "next";

import { Vazirmatn } from "next/font/google";

import { BRAND_NAME, storeDescription } from "@/shared/lib";
import "@/styles/globals.css";
import { clientEnv, webEnv } from "@/shared/lib/server";

import { AnalyticsScript } from "./_analytics-script.comp.client";

const vazirmatn = Vazirmatn({
  display: "swap",
  subsets: ["arabic", "latin"],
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

export const rootLayoutViewport: Viewport = {
  colorScheme: "light",
  // The brand navy (--brand, lab(13 18 -46.96)) for the first paint, when the top banner or the
  // home hero holds the top; the header then keeps it in step with the screen (useBrowserThemeColor).
  themeColor: "#001b65",
  viewportFit: "cover",
};

export function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      className={`${vazirmatn.variable} light overflow-x-clip`}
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
