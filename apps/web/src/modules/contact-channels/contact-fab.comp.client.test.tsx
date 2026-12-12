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

const { ContactFab } = await import("./contact-fab.comp.client");

const telegram: ContactChannel = {
  bannerText: null,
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

function withPath(path: string, run: () => void) {
  pathname = path;

  try {
    run();
  } finally {
    pathname = null;
  }
}

test("no fab channel renders nothing", () => {
  assert.equal(renderToStaticMarkup(<ContactFab channels={[]} />), "");
});

test("one channel is a single link named by its kind, with no menu", () => {
  const markup = renderToStaticMarkup(<ContactFab channels={[telegram]} />);

  assert.equal(markup.match(/<a /g)?.length, 1);
  assert.match(markup, /<a [^>]*aria-label="تلگرام"[^>]*href="https:\/\/t\.me\/nexload"/);
  assert.doesNotMatch(markup, /aria-expanded/);
  assert.doesNotMatch(markup, /<button/);
});

test("several channels are a closed menu button", () => {
  const markup = renderToStaticMarkup(<ContactFab channels={[telegram, instagram, phone]} />);

  assert.match(markup, /<button[^>]*aria-expanded="false"/);
  assert.match(markup, /<button[^>]*aria-label="راه‌های ارتباطی"/);
  // The list lives in the popover, which is not rendered while closed.
  assert.doesNotMatch(markup, /<a /);
});

test("the checkout flow shows no fab", () => {
  withPath("/checkout", () => {
    assert.equal(renderToStaticMarkup(<ContactFab channels={[telegram]} />), "");
  });
  withPath("/payment/callback", () => {
    assert.equal(renderToStaticMarkup(<ContactFab channels={[telegram, phone]} />), "");
  });
});

test("pages with a mobile bottom bar lift the fab above it", () => {
  withPath("/cart", () => {
    assert.match(renderToStaticMarkup(<ContactFab channels={[telegram]} />), /data-above-bar=""/);
  });
  withPath("/shop/c/hats", () => {
    assert.doesNotMatch(renderToStaticMarkup(<ContactFab channels={[telegram]} />), /data-above-bar/);
  });
});

test("catalog listings lift the fab above the filter bar", () => {
  for (const path of ["/shop", "/shop/c/caps", "/shop/c/caps/page/2"]) {
    withPath(path, () => {
      const markup = renderToStaticMarkup(<ContactFab channels={[telegram]} />);

      assert.match(markup, /data-above-filter-bar=""/);
      assert.doesNotMatch(markup, /data-above-bar=/);
    });
  }
  withPath("/shop/red-cap", () => {
    assert.doesNotMatch(renderToStaticMarkup(<ContactFab channels={[telegram]} />), /data-above-filter-bar/);
  });
});
