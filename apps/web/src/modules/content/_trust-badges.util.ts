import type { SiteChrome } from "./site-chrome.types";

export type TrustBadgeInput = SiteChrome["trust"];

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

/** The badges that the shop has, each with the page and the picture of its registry. */
export function trustBadgeLinks(trust: TrustBadgeInput): TrustBadgeLink[] {
  return [
    ...(trust.enamad ? [enamadBadge(trust.enamad)] : []),
    ...(trust.samandehi ? [samandehiBadge(trust.samandehi)] : []),
  ];
}
