import Link from "next/link";
import { Suspense } from "react";

import { Footer, FooterFallback } from "@/shared/layout/footer";
import { Header, HeaderFallback } from "@/shared/layout/header";
import { StorefrontProviders } from "@/shared/layout/storefront-providers";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <StorefrontProviders>
      <Link
        className="fixed start-4 top-3 z-toast inline-flex min-h-control-sm -translate-y-24 items-center rounded-control bg-background px-4 py-2 font-semibold text-foreground shadow-overlay transition-transform focus:translate-y-0"
        href="#main-content"
      >
        رفتن به محتوای اصلی
      </Link>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main id="main-content" tabIndex={-1}>{children}</main>
      <Suspense fallback={<FooterFallback />}>
        <Footer />
      </Suspense>
    </StorefrontProviders>
  );
}
