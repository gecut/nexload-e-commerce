import assert from "node:assert/strict";
import test from "node:test";

import { defaultHomePage } from "@repo/contracts/cms";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import type { HomeSection } from "./_composition.util";
import type { LandingData } from "./_data.types";

import { LandingView } from "./_view.comp";

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};
const logo = { alt: "نشان", height: 100, id: 1, url: "/media/logo.webp", width: 200 };
const category = {
  description: null,
  image: null,
  parentId: null,
  seoDescription: null,
  seoTitle: null,
  showOnHome: true,
};
const prices = {
  basePrice: null,
  discountPercent: null,
  maximumPrice: 480_000,
  minimumPrice: 480_000,
  minimumTierPrice: null,
  quantityPrices: [],
};

const landing: LandingData = {
  brands: [1, 2, 3].map((id) => ({ id, logo, slug: `brand-${id}`, title: `برند ${id}` })),
  categories: [{ ...category, id: 1, slug: "caps", title: "کپ" }],
  contactChannels: [],
  faqs: [{ answer: { root: { children: [] } }, category: "general", id: 1, question: "چطور سفارش بدهم؟" }],
  featuredProducts: [
    {
      brand: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      hasTierPricing: false,
      hoverImage: null,
      id: 1,
      image: null,
      inStock: true,
      priceChange: null,
      prices,
      rating: null,
      slug: "cap",
      title: "کپ کتان",
    },
  ],
  home: defaultHomePage,
  latestArticles: [
    {
      category: { description: null, id: 1, slug: "guide", title: "راهنما" },
      excerpt: "چند نکته",
      featuredImage: null,
      id: 1,
      publishedAt: null,
      slug: "guide",
      title: "نگهداری کلاه",
    },
  ],
  navigation: [],
  storeName: "فروشگاه",
};

function render(changes: Partial<LandingData> = {}, sections: HomeSection[] = landing.home.sections) {
  return renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <LandingView
        landing={{ ...landing, ...changes, home: { ...landing.home, sections } }}
      />
    </AppRouterContext.Provider>,
  );
}

const sectionIds = (html: string) =>
  [...html.matchAll(/<section\b[^>]*?\bid="([^"]+)"/g)].map(([, id]) => id);

test("the default page draws every default section in order, each under its own key", () => {
  assert.deepEqual(sectionIds(render()), [
    "about",
    "brands",
    "categories",
    "products",
    "custom-order",
    "banner",
    "articles",
    "faq",
  ]);
});

const secondVariants: HomeSection[] = [
  { key: "portfolio", variant: "gallery" },
  { key: "faq", variant: "hub" },
  { key: "articles", variant: "grid" },
  { key: "banner", variant: "overlay" },
  { key: "products", variant: "grid" },
  { key: "categories", variant: "grid" },
];

test("the order and the second variants of staff reach the page, and the arrow leads to the first section", () => {
  const html = render({}, secondVariants);

  assert.deepEqual(sectionIds(html), secondVariants.map(({ key }) => key));
  assert.match(html, /aria-label="ادامه صفحه"[^>]*href="#portfolio"/);
});

test("every heading that names a section exists once on the page, with one h1", () => {
  const html = render({}, [
    ...landing.home.sections,
    { key: "portfolio", variant: "gallery" },
  ]);
  const names = [...html.matchAll(/<section\b[^>]*?aria-labelledby="([^"]+)"/g)].map(([, id]) => id);

  assert.equal(names.length, 8);
  for (const name of names) assert.equal(html.split(`id="${name}"`).length, 2, name);
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
});

test("while the CMS does not answer, the page is our own sections and a banner with our photo", () => {
  const html = render({
    brands: [],
    categories: [],
    faqs: [],
    featuredProducts: [],
    latestArticles: [],
  });

  assert.deepEqual(sectionIds(html), ["about", "custom-order", "banner"]);
  assert.match(html, /banner-default/);
});

test("the blue band keeps clear of the blue footer only when it comes last", () => {
  const band: HomeSection = { key: "products", variant: "band" };
  const about: HomeSection = { key: "about", variant: "story" };

  assert.match(render({}, [about, band]), /class="[^"]*\bmb-section\b[^"]*" id="products"/);
  assert.doesNotMatch(render({}, [about, band, { key: "faq", variant: "hub" }]), /\bmb-section\b/);
});
