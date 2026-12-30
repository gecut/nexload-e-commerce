import Link from "next/link";
import { Suspense } from "react";

import { channelsFor, channelsWithIcons, ContactFab, TopBanner } from "@/modules/contact-channels";
import { getSiteChrome } from "@/modules/content/server";

import { Footer, FooterFallback } from "./footer.comp.server";
import { Header, HeaderFallback } from "./header.comp.server";
import { StorefrontProviders } from "./storefront.provider.client";

/** The staff announcement with every `banner` channel, read from the cached site chrome. */
async function ContactTopBanner() {
  const { bannerText, contactChannels } = await getSiteChrome();

  return <TopBanner channels={channelsWithIcons(channelsFor(contactChannels, "banner"))} text={bannerText} />;
}

/** The channels with the `fab` placement, in staff order, read from the cached site chrome. */
async function ContactFloatingButton() {
  const { contactChannels } = await getSiteChrome();

  return <ContactFab channels={channelsWithIcons(channelsFor(contactChannels, "fab"))} />;
}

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
      {/* Before the header, in the page flow: the sticky header follows it (globals.css, top banner). */}
      <Suspense fallback={null}>
        <ContactTopBanner />
      </Suspense>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <Suspense fallback={<FooterFallback />}>
        <Footer />
      </Suspense>
      <Suspense fallback={null}>
        <ContactFloatingButton />
      </Suspense>
    </StorefrontProviders>
  );
}
