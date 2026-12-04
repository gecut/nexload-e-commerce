import Link from "next/link";

import { getSiteChrome } from "@/modules/content/server";
import { defaultStoreName, fallbackNavigation, siteAssets } from "@/shared/config/site";
import { StaticImage as Image } from "@/shared/ui/static-image";

import { HeaderClient } from "./_header-client";
import { headerNavigation } from "./_header-navigation";

/** Reads the cached site chrome itself, so the layout never waits for content. */
export async function Header() {
  const { navigation, storeName } = await getSiteChrome();

  return (
    <HeaderClient navigation={headerNavigation(navigation)} storeName={storeName}>
      <Link className="flex shrink-0 items-center gap-2" href="/">
        <Image alt={storeName} height={34} preload src={siteAssets.logo} width={34} />
        <span className="text-lg font-black lg:text-xl">{storeName}</span>
      </Link>
    </HeaderClient>
  );
}

/** Static header shown while the site chrome loads. */
export function HeaderFallback() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 flex h-20 items-center bg-surface px-4 text-surface-foreground shadow-[0_8px_24px_rgb(16_25_105_/_0.2)] sm:px-6">
      <nav aria-label="ناوبری اصلی" className="site-container flex items-center gap-5">
        <span aria-hidden className="grid size-11 place-items-center rounded-xl border border-border md:hidden">☰</span>
        <Link className="flex shrink-0 items-center gap-2" href="/">
          <Image alt={defaultStoreName} height={34} preload src={siteAssets.logo} width={34} />
          <span className="text-lg font-black lg:text-xl">{defaultStoreName}</span>
        </Link>
        <div className="hidden flex-1 items-center gap-1 md:flex">
          {fallbackNavigation.map((item) => (
            <Link
              key={`${item.url}-${item.label}`}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-muted"
              href={item.url}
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
