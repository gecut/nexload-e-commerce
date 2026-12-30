import assert from "node:assert/strict";
import test from "node:test";

import { trustBadgeLinks } from "./_trust-badges.util";

test("no badge is rendered when neither registry is configured", () => {
  assert.deepEqual(trustBadgeLinks({ enamad: null, samandehi: null }), []);
});

test("an Enamad pair produces the registry verify and logo URLs", () => {
  assert.deepEqual(trustBadgeLinks({ enamad: { code: "aBc", id: "123" }, samandehi: null }), [
    {
      alt: "نماد اعتماد الکترونیکی",
      href: "https://trustseal.enamad.ir/?id=123&Code=aBc",
      image: "https://trustseal.enamad.ir/logo.aspx?id=123&Code=aBc",
      key: "enamad",
    },
  ]);
});

test("a Samandehi pair produces the registry verify and logo URLs", () => {
  assert.deepEqual(trustBadgeLinks({ enamad: null, samandehi: { code: "xyz", id: "456" } }), [
    {
      alt: "نشان ملی ثبت (ساماندهی)",
      href: "https://logo.samandehi.ir/Verify.aspx?id=456&p=xyz",
      image: "https://logo.samandehi.ir/logo.aspx?id=456&p=xyz",
      key: "samandehi",
    },
  ]);
});

test("the id and code are URL-encoded", () => {
  const badges = trustBadgeLinks({ enamad: { code: "a&b=c", id: "1 2" }, samandehi: null });

  assert.deepEqual(badges.map(({ href, image }) => ({ href, image })), [
    {
      href: "https://trustseal.enamad.ir/?id=1%202&Code=a%26b%3Dc",
      image: "https://trustseal.enamad.ir/logo.aspx?id=1%202&Code=a%26b%3Dc",
    },
  ]);
});
