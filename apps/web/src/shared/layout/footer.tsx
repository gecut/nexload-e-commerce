import { Phone as PhoneIcon } from "@solar-icons/react-perf/category/call/Linear";
import { Letter as MailIcon } from "@solar-icons/react-perf/category/messages/Linear";
import Link from "next/link";

import type { SiteChrome } from "@/modules/content/server";

import { TrustBadges } from "@/modules/content";
import { legalPagePath } from "@/modules/content/client";
import { getSiteChrome } from "@/modules/content/server";
import { defaultStoreName, fallbackNavigation, siteAssets, storeDescription } from "@/shared/config/site";
import { StaticImage as Image } from "@/shared/ui/static-image";

type FooterViewProps = {
  chrome: SiteChrome
};

type FooterColumn = {
  heading: string
  links: ReadonlyArray<readonly [label: string, href: string]>
};

const columns = [
  {
    heading: "فروشگاه",
    links: [
      ["همه محصولات", "/shop"],
      ["سبد خرید", "/cart"],
      ["علاقه‌مندی‌ها", "/profile/wish-list"],
      ["پیگیری سفارش‌ها", "/profile/orders"],
    ],
  },
  {
    heading: "کلاهت‌باکس",
    links: [
      ["درباره ما", "/about-us"],
      ["نمونه‌کارها", "/portfolio"],
      ["مجله", "/blogs"],
      ["همکاری با تأمین‌کنندگان", "/cooperation"],
    ],
  },
  {
    heading: "پشتیبانی",
    links: [
      ["تماس با ما", "/contact"],
      ["نشانی‌های من", "/profile/addresses"],
      ["اعلان‌ها", "/profile/notifications"],
      ["ورود یا ثبت‌نام", "/auth"],
    ],
  },
] as const satisfies ReadonlyArray<FooterColumn>;

const fallbackChrome: SiteChrome = {
  legalLinks: [],
  navigation: [...fallbackNavigation],
  storeName: defaultStoreName,
  supportEmail: null,
  supportPhone: null,
  trust: { enamad: null, samandehi: null },
};

/** Reads the cached site chrome itself, so the layout never waits for content. */
export async function Footer() {
  return <FooterView chrome={await getSiteChrome()} />;
}

/** Static footer shown while the site chrome loads: no legal links, contacts or badges. */
export function FooterFallback() {
  return <FooterView chrome={fallbackChrome} />;
}

function FooterView({ chrome }: FooterViewProps) {
  const { legalLinks, storeName, supportEmail, supportPhone, trust } = chrome;
  const legalColumn: FooterColumn[] = legalLinks.length > 0
    ? [{ heading: "قوانین", links: legalLinks.map((link) => [link.title, legalPagePath(link.key)] as const) }]
    : [];
  const footerColumns: FooterColumn[] = [...columns, ...legalColumn];

  return (
    <footer className="bg-surface text-surface-foreground relative overflow-hidden px-5">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] bg-size-[2rem_2rem] opacity-[0.045]"
      />

      <div className="site-container relative py-16 md:py-24">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_2fr] lg:gap-20">
          <div>
            <Link className="inline-flex items-center gap-3" href="/">
              <Image alt={storeName} height={38} src={siteAssets.logo} width={38} />
              <span className="text-2xl font-black">{storeName}</span>
            </Link>
            <p className="text-muted mt-5 max-w-md text-sm leading-8 md:text-base">
              {storeDescription}
            </p>
            <div className="mt-7 grid gap-3 text-sm">
              {supportPhone ? (
                <a
                  className="inline-flex w-fit items-center gap-2 font-bold"
                  dir="ltr"
                  href={`tel:${supportPhone}`}
                >
                  <PhoneIcon className="size-5" />
                  {supportPhone}
                </a>
              ) : null}
              {supportEmail ? (
                <a
                  className="inline-flex w-fit items-center gap-2 font-bold"
                  dir="ltr"
                  href={`mailto:${supportEmail}`}
                >
                  <MailIcon className="size-5" />
                  {supportEmail}
                </a>
              ) : null}
            </div>
            <TrustBadges trust={trust} />
          </div>

          <div className="grid gap-10 sm:grid-cols-2 xl:grid-cols-4">
            {footerColumns.map((column) => (
              <div key={column.heading}>
                <h2 className="text-muted font-black">/{column.heading}</h2>
                <ul className="mt-5 grid gap-3 text-sm">
                  {column.links.map(([label, href]) => (
                    <li key={href}>
                      <Link
                        className="text-muted hover:text-surface-foreground transition-colors"
                        href={href}
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="border-border text-muted mt-16 flex flex-col gap-3 border-t pt-7 text-center text-xs sm:flex-row sm:justify-between sm:text-start">
          <span>© {storeName}. همه حقوق محفوظ است.</span>
          <span>قیمت و موجودی نهایی در سبد خرید محاسبه می‌شود.</span>
        </div>
      </div>
    </footer>
  );
}
