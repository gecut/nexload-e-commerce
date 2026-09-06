import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { getLandingData } from "@/modules/content/server";
import {
  defaultStoreName,
  fallbackNavigation,
  siteAssets,
  storeDescription,
} from "@/shared/config/site";
import { Footer } from "@/shared/layout/footer";
import { Header } from "@/shared/layout/header";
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
  colorScheme: "light",
  themeColor: "#191f67",
};

const allowedNavigationPaths = new Set<string>([
  ...fallbackNavigation.map((item) => item.url),
  "/cooperation",
]);

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const landing = await getLandingData();
  const navigation = landing.navigation.filter((item) => allowedNavigationPaths.has(item.url));
  const resolvedNavigation = navigation.length > 0 ? navigation : [...fallbackNavigation];

  return (
    <html dir="rtl" lang="fa-IR">
      <body className="min-h-dvh overflow-x-clip bg-background text-foreground">
        <Link
          className="fixed start-4 top-3 z-[100] -translate-y-24 rounded-lg bg-background px-4 py-2 font-bold text-brand-ink shadow-lg transition-transform focus:translate-y-0"
          href="#main-content"
        >
          رفتن به محتوای اصلی
        </Link>
        <Suspense fallback={<HeaderFallback navigation={resolvedNavigation} storeName={landing.storeName} />}>
          <Header navigation={resolvedNavigation} storeName={landing.storeName} />
        </Suspense>
        <main id="main-content" tabIndex={-1}>{children}</main>
        <Footer
          storeName={landing.storeName}
          supportEmail={landing.supportEmail}
          supportPhone={landing.supportPhone}
        />
      </body>
    </html>
  );
}

function HeaderFallback({ navigation, storeName }: {
  navigation: Array<{ label: string; newTab: boolean; url: string }>
  storeName: string
}) {
  return (
    <header className="fixed inset-x-0 top-0 z-50 flex h-20 items-center bg-brand-ink px-4 text-background shadow-[0_8px_24px_rgb(16_25_105_/_0.2)] sm:px-6">
      <nav aria-label="ناوبری اصلی" className="site-container flex items-center gap-5">
        <span aria-hidden className="grid size-11 place-items-center rounded-xl border border-background/25 md:hidden">☰</span>
        <Link className="flex shrink-0 items-center gap-2" href="/">
          <Image alt="" height={34} priority src={siteAssets.logo} width={34} />
          <span className="text-lg font-black lg:text-xl">{storeName}</span>
        </Link>
        <div className="hidden flex-1 items-center gap-1 md:flex">
          {navigation.map((item) => (
            <Link
              key={`${item.url}-${item.label}`}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-background/82"
              href={item.url}
              rel={item.newTab ? "noreferrer" : undefined}
              target={item.newTab ? "_blank" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </div>
        <div className="ms-auto flex items-center gap-2 text-sm font-black">
          <Link className="rounded-xl border border-background/20 px-3 py-3" href="/auth">ورود</Link>
          <Link className="rounded-xl bg-accent px-3 py-3" href="/cart">سبد خرید</Link>
        </div>
      </nav>
    </header>
  );
}
