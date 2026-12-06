import assert from "node:assert/strict";
import test from "node:test";

import { legalConsentLinks } from "./_legal-consent.util";

test("both consent links resolve when the terms and privacy pages are published", () => {
  assert.deepEqual(
    legalConsentLinks([
      { key: "terms" },
      { key: "privacy" },
    ]),
    { privacyHref: "/privacy", termsHref: "/terms" },
  );
});

test("the consent keeps the terms text without a link when the terms page is missing", () => {
  assert.deepEqual(legalConsentLinks([{ key: "privacy" }]), {
    privacyHref: "/privacy",
    termsHref: null,
  });
});

test("no consent link resolves when the CMS returned no legal pages", () => {
  assert.deepEqual(legalConsentLinks([]), { privacyHref: null, termsHref: null });
});
