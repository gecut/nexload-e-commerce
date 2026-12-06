import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { FooterContact } from "./_footer-contact.comp";

const markup = renderToStaticMarkup(
  <FooterContact supportEmail="support@example.com" supportPhone="+982100000000" />,
);
const links = [...markup.matchAll(/<a class="([^"]*)"[^>]*href="(?:tel|mailto):/g)];

test("the phone and email links are at least a control tall", () => {
  assert.equal(links.length, 2);
  for (const [, className] of links)
    assert.match(className ?? "", /\bmin-h-control-sm\b/);
});
