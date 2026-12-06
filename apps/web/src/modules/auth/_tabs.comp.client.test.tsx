import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { AuthTabs } from "./_tabs.comp.client";

const html = renderToStaticMarkup(
  <AuthTabs
    activeTab="otp"
    onTabChange={() => undefined}
    otpPanel={<p>پیامک</p>}
    passwordPanel={<p>رمز</p>}
  />,
);

test("the mode tab labels stay on one line on a 375 px phone", () => {
  assert.match(html, /<span class="[^"]*\bwhitespace-nowrap\b[^"]*">ورود با پیامک<\/span>/);
  assert.match(html, /<span class="[^"]*\bwhitespace-nowrap\b[^"]*">ورود با رمز عبور<\/span>/);
});

test("the mode tab icons and side padding give way below sm", () => {
  const icons = html.match(/<svg[^>]*class="[^"]*"/g) ?? [];

  assert.equal(icons.length, 2);
  for (const icon of icons) assert.match(icon, /\bmax-sm:hidden\b/);
  assert.match(html, /max-sm:\*\*:data-\[slot=tabs-tab\]:px-2/);
});

test("the mode tabs reach the coarse-pointer control height", () => {
  assert.match(html, /\*\*:data-\[slot=tabs-tab\]:min-h-control-sm/);
});
