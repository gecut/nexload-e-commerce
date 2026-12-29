import assert from "node:assert/strict";
import test from "node:test";

import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import type { ContactChannel } from "./contact-channel.types";

import { channelsWithIcons } from "./channels-with-icons.util";
import { ContactFab } from "./contact-fab.comp.client";

const telegram: ContactChannel = {
  handle: "nexload",
  href: "https://t.me/nexload",
  kind: "telegram",
  label: "تلگرام",
  placements: ["fab"],
};

const instagram: ContactChannel = {
  ...telegram,
  handle: "nexload.shop",
  href: "https://instagram.com/nexload.shop",
  kind: "instagram",
  label: "اینستاگرام",
};

const phone: ContactChannel = {
  ...telegram,
  handle: "02112345678",
  href: "tel:02112345678",
  kind: "phone",
  label: "تلفن",
};

const renderAt = (path: string, channels: ContactChannel[]) =>
  renderToStaticMarkup(
    <PathnameContext.Provider value={path}>
      <ContactFab channels={channelsWithIcons(channels)} />
    </PathnameContext.Provider>,
  );

test("no fab channel renders nothing", () => {
  assert.equal(renderToStaticMarkup(<ContactFab channels={[]} />), "");
});

test("one channel is a single link named by its kind, with no menu", () => {
  const markup = renderToStaticMarkup(<ContactFab channels={channelsWithIcons([telegram])} />);

  assert.equal(markup.match(/<a /g)?.length, 1);
  assert.match(markup, /<a [^>]*aria-label="تلگرام"[^>]*href="https:\/\/t\.me\/nexload"/);
  assert.doesNotMatch(markup, /aria-expanded/);
  assert.doesNotMatch(markup, /<button/);
});

test("several channels are a closed menu button", () => {
  const markup = renderToStaticMarkup(<ContactFab channels={channelsWithIcons([telegram, instagram, phone])} />);

  assert.match(markup, /<button[^>]*aria-expanded="false"/);
  assert.match(markup, /<button[^>]*aria-label="راه‌های ارتباطی"/);
  // The list lives in the popover, which is not rendered while closed.
  assert.doesNotMatch(markup, /<a /);
});

test("the checkout flow shows no fab", () => {
  assert.equal(renderAt("/checkout", [telegram]), "");
  assert.equal(renderAt("/payment/callback", [telegram, phone]), "");
});

test("the fab carries the offset utility and no route-guessed bar flag", () => {
  for (const path of ["/cart", "/shop", "/shop/red-cap", "/profile/orders/42"]) {
    const markup = renderAt(path, [telegram]);

    // The lift above a mobile bar comes from the bar's own marker in globals.css.
    assert.match(markup, /class="[^"]*contact-fab-offset/);
    assert.doesNotMatch(markup, /data-above-/);
  }
});
