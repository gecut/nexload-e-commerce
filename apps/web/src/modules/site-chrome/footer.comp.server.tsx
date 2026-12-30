import Image from "next/image";
import Link from "next/link";

import type { SiteChrome } from "@/modules/content/server";

import { channelsFor } from "@/modules/contact-channels";
import { TrustBadges } from "@/modules/content";
import { legalPagePath } from "@/modules/content/features";
import { fallbackSiteChrome, getSiteChrome } from "@/modules/content/server";
import { BRAND_NAME, brandAssets, storeDescription } from "@/shared/lib";
import { IntentLink } from "@/shared/ui";

import { AccountLink } from "./_account-link.comp.client";
import { FooterChannels } from "./_footer-channels.comp";
import { FooterCurve } from "./_footer-curve.comp";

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

/** The studio's Persian and Latin wordmark (400×125), served as-is from `public/`. */
const gecutTypography = "/gecut-typography.webp";

const footerLinkClassName =
  "pointer-fine:hover:opacity-100 duration-fast ease-standard min-h-control-sm min-w-control-sm inline-flex items-center opacity-80 transition-opacity";

/** Reads the cached site chrome itself, so the layout never waits for content. */
export async function Footer() {
  return <FooterView chrome={await getSiteChrome()} />;
}

/** Static footer shown while the site chrome loads: no legal links, contacts or badges. */
export function FooterFallback() {
  return <FooterView chrome={fallbackSiteChrome} />;
}

function FooterView({ chrome }: FooterViewProps) {
  const { contactChannels, legalLinks, storeName, trust } = chrome;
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
    // The hero's look (owner decision 2026-12-08): full accent blue with white text, opened by the
    // hero's arc turned over. focus-on-accent keeps keyboard focus visible on the blue.
    // data-site-footer: the footer's bottom padding clears the home indicator and any fixed bar
    // below lg, and the page canvas turns blue behind it (globals.css).
    <footer
      className="bg-accent text-accent-foreground focus-on-accent relative"
      data-site-footer=""
    >
      <FooterCurve />
      <div className="site-container space-y-block pt-section pb-section">
        <div className="gap-block grid lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Link
              className="min-h-control-sm inline-flex items-center gap-3"
              href="/"
            >
              <Image
                alt=""
                height={40}
                src={brandAssets.tile}
                unoptimized
                width={40}
              />
              <span className="type-page-title">{storeName}</span>
            </Link>
            <p className="type-body mt-5 max-w-md opacity-80">
              {storeDescription}
            </p>
            <FooterChannels channels={channelsFor(contactChannels, "footer")} />
            <TrustBadges trust={trust} />
          </div>

          <div className="gap-x-inline gap-y-block grid grid-cols-2 xl:grid-cols-4">
            {footerColumns.map((column) => (
              <div key={column.heading}>
                <h2 className="type-label font-semibold opacity-70">
                  {column.heading}
                </h2>
                <ul className="type-body mt-3 grid">
                  {column.links.map(([label, href]) => (
                    <li key={href}>
                      {/* A member page goes through the account gate for a guest; every other link is plain. */}
                      {href.startsWith("/profile") ? (
                        <AccountLink
                          className={footerLinkClassName}
                          href={href}
                          reason={href === "/profile/wish-list" ? "wishlist" : "account"}
                        >
                          {label}
                        </AccountLink>
                      ) : (
                        <IntentLink className={footerLinkClassName} href={href} idle="nothing">
                          {label}
                        </IntentLink>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Spacing, not a hairline, sets the legal row apart from the columns. */}
        <div className="flex flex-col items-center gap-5 pt-7 sm:flex-row sm:justify-between">
          <div className="type-caption flex flex-col gap-1 text-center opacity-70 sm:text-start">
            <span>© {storeName}. همه حقوق محفوظ است.</span>
            <span>قیمت و موجودی نهایی در سبد خرید محاسبه می‌شود.</span>
          </div>
          {/* The studio's credit: its own logo, in its own colours, on an all-white box. */}
          <div className="rounded-soft bg-white px-4 py-2.5">
            <Image
              alt="طراحی و توسعه: جیکات وب"
              className="h-9 w-auto"
              height={125}
              src={gecutTypography}
              unoptimized
              width={400}
            />
          </div>
        </div>
      </div>
      {/* The studio's green, one continuous line along the very end of the footer. */}
      <div aria-hidden="true" className="footer-credit-line absolute inset-x-0 bottom-0 h-1.5" />
    </footer>
  );
}
