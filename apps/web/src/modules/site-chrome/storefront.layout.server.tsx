import Link from "next/link";
import { Suspense } from "react";

import { Footer, FooterFallback } from "./footer.comp.server";
import { Header, HeaderFallback } from "./header.comp.server";
import { StorefrontProviders } from "./storefront.provider.client";

export function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <StorefrontProviders>
      {/* flat-exception: floating layer. The skip link floats over the page while it has focus. */}
      <Link
        className="z-toast min-h-control-sm rounded-soft bg-background text-foreground shadow-overlay fixed start-4 top-3 inline-flex -translate-y-24 items-center px-4 py-2 font-semibold transition-transform focus:translate-y-0"
        href="#main-content"
      >
        رفتن به محتوای اصلی
      </Link>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <Suspense fallback={<FooterFallback />}>
        <Footer />
      </Suspense>
    </StorefrontProviders>
  );
}
