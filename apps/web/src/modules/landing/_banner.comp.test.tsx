import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { LandingData } from "./_data.types";

import { BannerSection } from "./_banner.comp";

const photo: NonNullable<LandingData["home"]["bannerImage"]> = {
  alt: "ویترین فروشگاه",
  height: 1080,
  id: 1,
  largeUrl: "/media/shop-large.webp",
  url: "/media/shop.webp",
  width: 1920,
};

for (const variant of ["split", "overlay"] as const) {
  const html = renderToStaticMarkup(<BannerSection image={photo} variant={variant} />);

  test(`${variant}: the photo of staff has its own alt text and both of its files`, () => {
    assert.match(html, /alt="ویترین فروشگاه"/);
    assert.match(html, /\/media\/shop-large\.webp 1080w/);
    assert.match(html, /\/media\/shop\.webp 1920w/);
  });

  test(`${variant}: the slot is 16:9 before the photo loads, and the photo does not fight the hero for the first bytes`, () => {
    assert.match(html, /\baspect-video\b/);
    assert.match(html, /loading="lazy"/);
  });

  test(`${variant}: the words are no part of the photo slot, and one button opens the shop`, () => {
    const slot = /aspect-video[^>]*>(.*?)<\/div>/s.exec(html)?.[1] ?? "";

    assert.match(slot, /<img/);
    assert.doesNotMatch(slot, /<h2|<p|<a/);
    assert.equal((html.match(/<a\b/g) ?? []).length, 1);
    assert.match(html, /<a[^>]*href="\/shop"/);
  });
}

test("without a photo of staff the banner shows ours", () => {
  const html = renderToStaticMarkup(<BannerSection image={null} variant="split" />);

  assert.match(html, /\/_assets\/kolahatbox\/banner-default-/);
  assert.match(html, /<img[^>]*alt="[^"]+"/);
});
