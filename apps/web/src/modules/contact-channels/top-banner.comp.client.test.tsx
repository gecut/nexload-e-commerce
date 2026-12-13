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
  assert.equal(renderToStaticMarkup(<TopBanner channels={[telegram]} text={null} />), "");
});

test("the banner shows the text after a decorative notification icon", () => {
  const markup = renderToStaticMarkup(<TopBanner channels={[]} text={TEXT} />);

  assert.match(markup, new RegExp(`<svg[^>]*aria-hidden="true".*${TEXT}`));
  // The text is the announcement itself, not a link.
  assert.doesNotMatch(markup, /<a /);
});

test("every banner channel follows the text as an icon link named by its kind", () => {
  const markup = renderToStaticMarkup(<TopBanner channels={[telegram, instagram]} text={TEXT} />);

  assert.match(markup, /<a aria-label="تلگرام"[^>]*href="https:\/\/t\.me\/nexload"/);
  assert.match(markup, /<a aria-label="اینستاگرام"[^>]*href="https:\/\/instagram\.com\/nexload"/);
  assert.ok(markup.indexOf(TEXT) < markup.indexOf('aria-label="تلگرام"'));
  assert.ok(markup.indexOf('aria-label="تلگرام"') < markup.indexOf('aria-label="اینستاگرام"'));
});

test("the banner carries a close button", () => {
  const markup = renderToStaticMarkup(<TopBanner channels={[telegram]} text={TEXT} />);

  assert.match(markup, /<button[^>]*aria-label="بستن"/);
  // The icon is decorative: the button's label names it.
  assert.match(markup, /<button[^>]*aria-label="بستن"[^>]*><svg[^>]*aria-hidden="true"/);
});

test("a pre-paint script hides a banner closed earlier in this tab", () => {
  const markup = renderToStaticMarkup(<TopBanner channels={[telegram]} text={TEXT} />);

  assert.match(markup, /<script>.*kb:top-banner-closed.*data-top-banner-closed.*<\/script>/);
  assert.ok(markup.indexOf("<script>") < markup.indexOf("data-top-banner="));
});

test("the checkout flow shows no banner", () => {
  pathname = "/checkout";

  try {
    assert.doesNotMatch(renderToStaticMarkup(<TopBanner channels={[telegram]} text={TEXT} />), /data-top-banner=/);
  } finally {
    pathname = null;
  }
});
