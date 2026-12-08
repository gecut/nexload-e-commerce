import Image from "next/image";
import Link from "next/link";

import type { SiteChrome } from "@/modules/content/server";

import { TrustBadges } from "@/modules/content";
import { legalPagePath } from "@/modules/content/client";
import { fallbackSiteChrome, getSiteChrome } from "@/modules/content/server";
import { BRAND_NAME, brandAssets, storeDescription } from "@/shared/lib";

import { FooterContact } from "./_footer-contact.comp";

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
    // Flat: the footer is the white page itself, with no pattern layer (spec §1.3).
    <footer className="bg-surface text-surface-foreground">
      <div className="site-container space-y-block py-section">
        <div className="gap-block grid lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Link
              className="min-h-control-sm inline-flex items-center gap-3"
              href="/"
            >
              <Image
                alt=""
                height={40}
                src={brandAssets.microMark}
                unoptimized
                width={40}
              />
              <span className="type-page-title">{storeName}</span>
            </Link>
            <p className="text-muted type-body mt-5 max-w-md">
              {storeDescription}
            </p>
            <FooterContact
              supportEmail={supportEmail}
              supportPhone={supportPhone}
            />
            <TrustBadges trust={trust} />
          </div>

          <div className="gap-x-inline gap-y-block grid grid-cols-2 xl:grid-cols-4">
            {footerColumns.map((column) => (
              <div key={column.heading}>
                <h2 className="text-muted type-label font-semibold">
                  {column.heading}
                </h2>
                <ul className="type-body mt-3 grid">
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

        {/* Spacing, not a hairline, sets the legal row apart from the columns. */}
        <div className="text-muted type-caption flex flex-col gap-3 pt-7 text-center sm:flex-row sm:justify-between sm:text-start">
          <span>© {storeName}. همه حقوق محفوظ است.</span>
          <span>قیمت و موجودی نهایی در سبد خرید محاسبه می‌شود.</span>
        </div>
      </div>
    </footer>
  );
}
