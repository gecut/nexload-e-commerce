import { Phone as PhoneIcon } from "@solar-icons/react-perf/category/call/Linear";
import { Letter as MailIcon } from "@solar-icons/react-perf/category/messages/Linear";
import Link from "next/link";

import type { SiteChrome } from "@/modules/content/server";

import { TrustBadges } from "@/modules/content";
import { legalPagePath } from "@/modules/content/client";
import { fallbackSiteChrome, getSiteChrome } from "@/modules/content/server";
import { BRAND_NAME } from "@/shared/config/labels";
import { siteAssets, storeDescription } from "@/shared/config/site";
import { Ltr } from "@/shared/ui/ltr";
import { StaticImage as Image } from "@/shared/ui/static-image";

type FooterViewProps = {
  chrome: SiteChrome;
};

type FooterColumn = {
  heading: string;
  links: ReadonlyArray<readonly [label: string, href: string]>;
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
    heading: BRAND_NAME,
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

/** Reads the cached site chrome itself, so the layout never waits for content. */
export async function Footer() {
  return <FooterView chrome={await getSiteChrome()} />;
}

/** Static footer shown while the site chrome loads: no legal links, contacts or badges. */
export function FooterFallback() {
  return <FooterView chrome={fallbackSiteChrome} />;
}

function FooterView({ chrome }: FooterViewProps) {
  const { legalLinks, storeName, supportEmail, supportPhone, trust } = chrome;
  const legalColumn: FooterColumn[] =
    legalLinks.length > 0
      ? [
          {
            heading: "قوانین",
            links: legalLinks.map(
              (link) => [link.title, legalPagePath(link.key)] as const,
            ),
          },
        ]
      : [];
  const footerColumns: FooterColumn[] = [...columns, ...legalColumn];

  return (
    <footer className="bg-surface text-surface-foreground relative overflow-hidden px-5">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] bg-size-[2rem_2rem] opacity-[0.045]"
      />

      <div className="site-container space-y-block py-section relative">
        <div className="gap-block grid lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Link
              className="min-h-control-sm inline-flex items-center gap-3"
              href="/"
            >
              <Image
                alt={storeName}
                height={38}
                src={siteAssets.logo}
                width={38}
              />
              <span className="type-page-title">{storeName}</span>
            </Link>
            <p className="text-muted type-body mt-5 max-w-md">
              {storeDescription}
            </p>
            <div className="type-body mt-7 grid gap-3">
              {supportPhone ? (
                <a
                  className="inline-flex w-fit items-center gap-2 font-semibold"
                  dir="ltr"
                  href={`tel:${supportPhone}`}
                >
                  <PhoneIcon className="size-5" />
                  <Ltr>{supportPhone}</Ltr>
                </a>
              ) : null}
              {supportEmail ? (
                <a
                  className="inline-flex w-fit items-center gap-2 font-semibold"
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

          <div className="gap-block grid sm:grid-cols-2 xl:grid-cols-4">
            {footerColumns.map((column) => (
              <div key={column.heading}>
                <h2 className="text-muted type-label font-semibold">
                  {column.heading}
                </h2>
                <ul className="type-body mt-5 grid">
                  {column.links.map(([label, href]) => (
                    <li key={href}>
                      <Link
                        className="text-muted hover:text-surface-foreground min-h-control-sm min-w-control-sm inline-flex items-center transition-colors"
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

        <div className="border-border text-muted type-caption flex flex-col gap-3 border-t pt-7 text-center sm:flex-row sm:justify-between sm:text-start">
          <span>© {storeName}. همه حقوق محفوظ است.</span>
          <span>قیمت و موجودی نهایی در سبد خرید محاسبه می‌شود.</span>
        </div>
      </div>
    </footer>
  );
}
