import Link from "next/link";

import type { LegalLink } from "@/modules/content/features";

import { BRAND_NAME } from "@/shared/lib";

import { legalConsentLinks } from "./_legal-consent.util";

export function CheckoutLegalConsent({
  legalLinks,
}: {
  legalLinks: ReadonlyArray<LegalLink>;
}) {
  const { privacyHref, termsHref } = legalConsentLinks(legalLinks);

  return (
    <p className="type-caption text-muted mt-6">
      با ثبت سفارش، <ConsentLink href={termsHref}>قوانین و مقررات</ConsentLink>{" "}
      و <ConsentLink href={privacyHref}>حریم خصوصی</ConsentLink> {BRAND_NAME} را
      می‌پذیرم.
    </p>
  );
}

function ConsentLink({
  children,
  href,
}: {
  children: string;
  href: string | null;
}) {
  if (href === null) return children;

  return (
    <Link
      className="text-accent font-semibold underline-offset-4 hover:underline"
      href={href}
      target="_blank"
    >
      {children}
    </Link>
  );
}
