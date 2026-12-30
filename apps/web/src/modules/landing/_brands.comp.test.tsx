import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { LandingData } from "./_data.types";

import { BrandsSection } from "./_brands.comp";

const logo = { alt: "نشان", height: 100, id: 1, url: "/media/logo.webp", width: 200 };
const brands: LandingData["brands"] = [
  { id: 1, logo, slug: "north-cap", title: "نورث کپ" },
  { id: 2, logo, slug: "نمدمال", title: "نمدمال" },
  { id: 3, logo, slug: "atlas", title: "پوشاک و کلاه اطلس شرق" },
];

const html = renderToStaticMarkup(<BrandsSection brands={brands} />);
const links = html.match(/<a\b[^>]*>/g) ?? [];

test("every brand opens the shop with its own filter, also with a Persian slug", () => {
  assert.match(html, /href="\/shop\/results\?brand=north-cap"/);
  assert.ok(html.includes(`href="/shop/results?brand=${encodeURIComponent("نمدمال")}"`));
});

test("the moving copies are no extra stops: the keyboard reaches each brand once", () => {
  const stops = links.filter((link) => !link.includes('tabindex="-1"'));

  assert.ok(links.length > brands.length);
  assert.equal(stops.length, brands.length);
});

test("a screen reader hears the name of the brand, not the logo", () => {
  assert.match(html, /<span class="sr-only">محصولات پوشاک و کلاه اطلس شرق<\/span>/);
  assert.doesNotMatch(html, /alt="نشان"/);
});

test("one named button stops the rows, and it stands outside what assistive technology skips", () => {
  const button = /<button[^>]*aria-label="توقف حرکت نشان‌ها"[^>]*>/.exec(html);
  const hiddenRow = /<div aria-hidden="true"><div/.exec(html);

  assert.ok(button);
  assert.ok(hiddenRow);
  assert.equal(html.match(/<button/g)?.length, 1);
  // Every round of both rows answers to the button.
  const rounds = html.match(/animate-marquee/g)?.length ?? 0;

  assert.equal(html.match(/in-data-marquee-paused:\[animation-play-state:paused\]/g)?.length, rounds);
});
