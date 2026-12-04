type LegalConsentLink = { key: string };

export type LegalConsentLinks = {
  privacyHref: string | null
  termsHref: string | null
};

function hrefFor(legalLinks: ReadonlyArray<LegalConsentLink>, key: string): string | null {
  return legalLinks.some((link) => link.key === key) ? `/${key}` : null;
}

// The consent text always renders; a page the CMS did not publish keeps its words without a dead link.
export function legalConsentLinks(legalLinks: ReadonlyArray<LegalConsentLink>): LegalConsentLinks {
  return {
    privacyHref: hrefFor(legalLinks, "privacy"),
    termsHref: hrefFor(legalLinks, "terms"),
  };
}
