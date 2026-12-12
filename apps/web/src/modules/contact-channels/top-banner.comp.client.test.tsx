import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { ContactChannel } from "./contact-channel.types";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = (await import(bunTestSpecifier)) as { mock: ModuleMocker };

// Outside a router `usePathname` returns null; a test sets a path and puts it back. Bun module mocks are
// process-wide, so every other export stays real.
let pathname: string | null = null;
const realNavigation = await import("next/navigation");

mock.module("next/navigation", () => ({ ...realNavigation, usePathname: () => pathname }));

const { TopBanner } = await import("./top-banner.comp.client");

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
  // The icon is decorative: the button's label names it.
  assert.match(markup, /<button[^>]*aria-label="بستن"[^>]*><svg[^>]*aria-hidden="true"/);
});

test("a pre-paint script hides a banner closed earlier in this tab", () => {
  const markup = renderToStaticMarkup(<TopBanner channel={telegram} />);

  assert.match(markup, /<script>.*kb:top-banner-closed.*data-top-banner-closed.*<\/script>/);
  assert.ok(markup.indexOf("<script>") < markup.indexOf("data-top-banner="));
});

test("the checkout flow shows no banner", () => {
  pathname = "/checkout";

  try {
    assert.doesNotMatch(renderToStaticMarkup(<TopBanner channel={telegram} />), /data-top-banner=/);
  } finally {
    pathname = null;
  }
});
