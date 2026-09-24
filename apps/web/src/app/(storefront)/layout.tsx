import Link from "next/link";
import { Suspense } from "react";

import { getLandingData } from "@/modules/content/server";
import { fallbackNavigation, siteAssets } from "@/shared/config/site";
import { Footer } from "@/shared/layout/footer";
import { Header } from "@/shared/layout/header";
import { StorefrontProviders } from "@/shared/layout/storefront-providers";
import { StaticImage as Image } from "@/shared/ui/static-image";

const allowedNavigationPaths = new Set<string>([
  ...fallbackNavigation.map((item) => item.url),
  "/cooperation",
]);

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const landing = await getLandingData();
  const navigation = landing.navigation.filter((item) => allowedNavigationPaths.has(item.url));
  const resolvedNavigation = navigation.length > 0 ? navigation : [...fallbackNavigation];

  return (
    <StorefrontProviders>
      <Link
        className="fixed start-4 top-3 z-[100] -translate-y-24 rounded-lg bg-background px-4 py-2 font-bold text-foreground shadow-lg transition-transform focus:translate-y-0"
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
    </StorefrontProviders>
  );
}

function HeaderFallback({ navigation, storeName }: {
  navigation: Array<{ label: string; newTab: boolean; url: string }>
  storeName: string
}) {
  return (
    <header className="fixed inset-x-0 top-0 z-50 flex h-20 items-center bg-surface px-4 text-surface-foreground shadow-[0_8px_24px_rgb(16_25_105_/_0.2)] sm:px-6">
      <nav aria-label="ناوبری اصلی" className="site-container flex items-center gap-5">
        <span aria-hidden className="grid size-11 place-items-center rounded-xl border border-border md:hidden">☰</span>
        <Link className="flex shrink-0 items-center gap-2" href="/">
          <Image alt={storeName} height={34} preload src={siteAssets.logo} width={34} />
          <span className="text-lg font-black lg:text-xl">{storeName}</span>
        </Link>
        <div className="hidden flex-1 items-center gap-1 md:flex">
          {navigation.map((item) => (
            <Link
              key={`${item.url}-${item.label}`}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-muted"
              href={item.url}
              rel={item.newTab ? "noreferrer" : undefined}
              target={item.newTab ? "_blank" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </div>
        <div className="ms-auto flex items-center gap-2 text-sm font-black">
          <Link className="rounded-xl border border-border px-3 py-3" href="/auth">ورود</Link>
          <Link className="rounded-xl bg-accent px-3 py-3 text-accent-foreground" href="/cart">سبد خرید</Link>
        </div>
      </nav>
    </header>
  );
}
