import type { Metadata, Viewport } from "next";

import { Vazirmatn } from "next/font/google";

import { BRAND_NAME, storeDescription } from "@/shared/lib";
import "@/styles/globals.css";
import { webEnv } from "@/shared/lib/server";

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
  themeColor: "#191f67",
  viewportFit: "cover",
};

export function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      className={`${vazirmatn.variable} light overflow-x-clip`}
      data-theme="light"
      dir="rtl"
      lang="fa-IR"
      // The top banner's pre-paint script may add data-top-banner-closed before hydration.
      suppressHydrationWarning
    >
      <body className="bg-background text-foreground min-h-svh overflow-x-clip font-sans">
        {children}
      </body>
    </html>
  );
}
