import Image from "next/image";

import type { SiteChrome } from "./site-chrome.types";

type TrustBadgeInput = SiteChrome["trust"];

type TrustBadgePair = NonNullable<TrustBadgeInput["enamad"]>;

type TrustBadgeLink = {
  alt: string;
  href: string;
  image: string;
  key: "enamad" | "samandehi";
};

// Operator check: compare these forms with the snippet each registry gives the store owner.
function enamadBadge({ code, id }: TrustBadgePair): TrustBadgeLink {
  const query = `id=${encodeURIComponent(id)}&Code=${encodeURIComponent(code)}`;

  return {
    alt: "نماد اعتماد الکترونیکی",
    href: `https://trustseal.enamad.ir/?${query}`,
    image: `https://trustseal.enamad.ir/logo.aspx?${query}`,
    key: "enamad",
  };
}

function samandehiBadge({ code, id }: TrustBadgePair): TrustBadgeLink {
  const query = `id=${encodeURIComponent(id)}&p=${encodeURIComponent(code)}`;

  return {
    alt: "نشان ملی ثبت (ساماندهی)",
    href: `https://logo.samandehi.ir/Verify.aspx?${query}`,
    image: `https://logo.samandehi.ir/logo.aspx?${query}`,
    key: "samandehi",
  };
}

export function trustBadgeLinks(trust: TrustBadgeInput): TrustBadgeLink[] {
  return [
    ...(trust.enamad ? [enamadBadge(trust.enamad)] : []),
    ...(trust.samandehi ? [samandehiBadge(trust.samandehi)] : []),
  ];
}

export function TrustBadges({ trust }: { trust: TrustBadgeInput }) {
  const badges = trustBadgeLinks(trust);

  if (badges.length === 0) return null;

  return (
    <ul aria-label="نشان‌های اعتماد" className="mt-7 flex flex-wrap gap-3">
      {badges.map((badge) => (
        <li key={badge.key}>
          {/* The registries verify the badge by the referrer, so it is sent as the origin. */}
          <a
            className="rounded-card bg-background block p-1"
            href={badge.href}
            referrerPolicy="origin"
            rel="noopener"
            target="_blank"
          >
            <Image
              alt={badge.alt}
              height={80}
              referrerPolicy="origin"
              src={badge.image}
              unoptimized
              width={80}
            />
          </a>
        </li>
      ))}
    </ul>
  );
}
