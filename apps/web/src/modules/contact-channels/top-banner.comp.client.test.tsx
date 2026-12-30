import assert from "node:assert/strict";
import test from "node:test";

import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import type { ContactChannel } from "./contact-channel.types";

import { channelsWithIcons } from "./channels-with-icons.comp";
import { TopBanner } from "./top-banner.comp.client";

const telegram: ContactChannel = {
  handle: "nexload",
  href: "https://t.me/nexload",
  kind: "telegram",
  label: "تلگرام",
  placements: ["banner"],
};

const instagram: ContactChannel = {
  handle: "nexload",
  href: "https://instagram.com/nexload",
  kind: "instagram",
  label: "اینستاگرام",
  placements: ["banner"],
};

const TEXT = "ارسال رایگان برای سفارش‌های بالای یک میلیون تومان";

test("no banner text renders nothing, even with banner channels", () => {
  assert.equal(renderToStaticMarkup(<TopBanner channels={channelsWithIcons([telegram])} text={null} />), "");
});

test("the banner shows the text after a decorative notification icon", () => {
  const markup = renderToStaticMarkup(<TopBanner channels={[]} text={TEXT} />);

  assert.match(markup, new RegExp(`<span aria-hidden="true"[^>]*><svg.*${TEXT}`));
  // The text is the announcement itself, not a link.
  assert.doesNotMatch(markup, /<a /);
});

test("every banner channel follows the text as an icon link named by its kind", () => {
  const markup = renderToStaticMarkup(<TopBanner channels={channelsWithIcons([telegram, instagram])} text={TEXT} />);

  assert.match(markup, /<a aria-label="تلگرام"[^>]*href="https:\/\/t\.me\/nexload"/);
  assert.match(markup, /<a aria-label="اینستاگرام"[^>]*href="https:\/\/instagram\.com\/nexload"/);
  assert.ok(markup.indexOf(TEXT) < markup.indexOf('aria-label="تلگرام"'));
  assert.ok(markup.indexOf('aria-label="تلگرام"') < markup.indexOf('aria-label="اینستاگرام"'));
});

test("the banner has no close button and no pre-paint script", () => {
  const markup = renderToStaticMarkup(<TopBanner channels={channelsWithIcons([telegram])} text={TEXT} />);

  assert.doesNotMatch(markup, /<button/);
  assert.doesNotMatch(markup, /<script/);
});

test("the checkout flow shows no banner", () => {
  const markup = renderToStaticMarkup(
    <PathnameContext.Provider value="/checkout">
      <TopBanner channels={channelsWithIcons([telegram])} text={TEXT} />
    </PathnameContext.Provider>,
  );

  assert.doesNotMatch(markup, /data-top-banner=/);
});
