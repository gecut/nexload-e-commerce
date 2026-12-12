import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { ContactChannel } from "@/modules/contact-channels";

import { FooterChannels } from "./_footer-channels.comp";

const base: ContactChannel = {
  bannerText: null,
  handle: "x",
  href: "",
  kind: "phone",
  label: "",
  placements: ["footer"],
};
const phone: ContactChannel = {
  ...base,
  handle: "+982100000000",
  href: "tel:+982100000000",
  kind: "phone",
  label: "تلفن",
};
const email: ContactChannel = {
  ...base,
  handle: "support@example.com",
  href: "mailto:support@example.com",
  kind: "email",
  label: "ایمیل",
};
const instagram: ContactChannel = {
  ...base,
  handle: "nexload",
  href: "https://instagram.com/nexload",
  kind: "instagram",
  label: "اینستاگرام",
};

test("phone and email are text links, a social kind is an icon link", () => {
  const markup = renderToStaticMarkup(
    <FooterChannels channels={[phone, email, instagram]} />,
  );

  assert.match(markup, /href="tel:\+982100000000"/);
  assert.match(markup, />\+۹۸۲۱۰۰۰۰۰۰۰۰<\/span>/);
  assert.match(markup, /href="mailto:support@example.com"/);
  assert.match(markup, />support@example.com<\/span><\/a>/);
  assert.match(markup, /aria-label="اینستاگرام"/);
  assert.equal([...markup.matchAll(/aria-label=/g)].length, 1);
});

test("every footer link is at least a control tall", () => {
  const markup = renderToStaticMarkup(
    <FooterChannels channels={[phone, email, instagram]} />,
  );
  const links = [...markup.matchAll(/<a [^>]*?class="([^"]*)"/g)];

  assert.equal(links.length, 3);
  for (const [, className] of links)
    assert.match(className ?? "", /\bmin-h-control-sm\b/);
});

test("an empty list renders nothing", () => {
  assert.equal(renderToStaticMarkup(<FooterChannels channels={[]} />), "");
});
