import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { ContactChannel } from "./contact-channel.types";

import { TopBanner } from "./top-banner.comp.client";

const telegram: ContactChannel = {
  bannerText: null,
  handle: "nexload",
  href: "https://t.me/nexload",
  kind: "telegram",
  label: "تلگرام",
  placements: ["banner"],
};

test("no banner channel renders nothing", () => {
  assert.equal(renderToStaticMarkup(<TopBanner channel={null} />), "");
});

test("the link shows the banner text when staff wrote one", () => {
  const markup = renderToStaticMarkup(
    <TopBanner channel={{ ...telegram, bannerText: "سفارش سریع در تلگرام" }} />,
  );

  assert.match(markup, /href="https:\/\/t\.me\/nexload"[^>]*>.*سفارش سریع در تلگرام<\/span><\/a>/);
  assert.doesNotMatch(markup, />تلگرام</);
});

test("without banner text the link shows the kind label", () => {
  const markup = renderToStaticMarkup(<TopBanner channel={telegram} />);

  assert.match(markup, /href="https:\/\/t\.me\/nexload"[^>]*>.*تلگرام<\/span><\/a>/);
});

test("the banner carries a close button", () => {
  const markup = renderToStaticMarkup(<TopBanner channel={telegram} />);

  assert.match(markup, /<button[^>]*aria-label="بستن"/);
});

test("a pre-paint script hides a banner closed earlier in this tab", () => {
  const markup = renderToStaticMarkup(<TopBanner channel={telegram} />);

  assert.match(markup, /<script>.*kb:top-banner-closed.*data-top-banner-closed.*<\/script>/);
  assert.ok(markup.indexOf("<script>") < markup.indexOf("data-top-banner="));
});
