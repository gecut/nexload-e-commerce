import type { LegalLink } from "@/modules/content/features";

import { legalPagePath } from "@/modules/content/features";

type LegalConsentLink = Pick<LegalLink, "key">;

export type LegalConsentLinks = {
  privacyHref: string | null
  termsHref: string | null
};

function hrefFor(legalLinks: ReadonlyArray<LegalConsentLink>, key: LegalConsentLink["key"]): string | null {
  return legalLinks.some((link) => link.key === key) ? legalPagePath(key) : null;
}

// The consent text always renders; a page the CMS did not publish keeps its words without a dead link.
export function legalConsentLinks(legalLinks: ReadonlyArray<LegalConsentLink>): LegalConsentLinks {
  return {
    privacyHref: hrefFor(legalLinks, "privacy"),
    termsHref: hrefFor(legalLinks, "terms"),
  };
}
