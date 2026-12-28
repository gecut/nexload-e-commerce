import assert from "node:assert/strict";
import test from "node:test";

import type { LandingData } from "./_data.types";

import { composeHome, type HomeSection } from "./_composition.util";

const logo = { alt: "نشان", height: 100, id: 1, url: "/media/logo.webp", width: 200 };

const landing: LandingData = {
  brands: [1, 2, 3].map((id) => ({ id, logo, slug: `brand-${id}`, title: `برند ${id}` })),
  categories: [
    {
      description: null,
      id: 1,
      image: null,
      parentId: null,
      seoDescription: null,
      seoTitle: null,
      showOnHome: true,
      slug: "caps",
      title: "کپ",
    },
  ],
  contactChannels: [],
  faqs: [{ answer: { root: {} }, category: "general", id: 1, question: "چطور سفارش بدهم؟" }],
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
      prices: {
        basePrice: null,
        discountPercent: null,
        maximumPrice: 1,
        minimumPrice: 1,
        minimumTierPrice: null,
        quantityPrices: [],
      },
      rating: null,
      slug: "cap",
      title: "کپ",
    },
  ],
  home: { bannerImage: null, heroVariant: "full", sections: [] },
  latestArticles: [
    {
      category: { description: null, id: 1, slug: "guide", title: "راهنما" },
      excerpt: "متن",
      featuredImage: null,
      id: 1,
      publishedAt: null,
      slug: "guide",
      title: "راهنما",
    },
  ],
  navigation: [],
  storeName: "فروشگاه",
};

const allSections: HomeSection[] = [
  { key: "about", variant: "story" },
  { key: "brands", variant: "marquee" },
  { key: "categories", variant: "tiles" },
  { key: "products", variant: "band" },
  { key: "custom-order", variant: "panel" },
  { key: "banner", variant: "split" },
  { key: "portfolio", variant: "gallery" },
  { key: "articles", variant: "carousel" },
  { key: "faq", variant: "hub" },
];

const none = { after: false, before: false };

function compose(sections: HomeSection[], changes: Partial<LandingData> = {}) {
  return composeHome({ ...landing, ...changes, home: { ...landing.home, sections } });
}

/** Every order of the list, one at a time: nine sections have 362,880. */
function* ordersOf(sections: HomeSection[]): Generator<HomeSection[]> {
  if (sections.length <= 1) {
    yield sections;

    return;
  }
  for (const [index, first] of sections.entries()) {
    for (const rest of ordersOf(sections.toSpliced(index, 1))) yield [first, ...rest];
  }
}

test("in every order the arrow leads to the first section, and only a band at an end gets space there", () => {
  let orders = 0;

  for (const order of ordersOf(allSections)) {
    const { heroTarget, sections } = compose(order);
    const bandIndex = order.findIndex(({ key }) => key === "products");
    const spaced = sections.flatMap(({ space }, index) => (space.after || space.before ? [index] : []));
    const band = sections[bandIndex];

    // One plain condition: 362,880 deep comparisons would take most of a minute.
    const isRight =
      heroTarget === order[0]?.key
      && sections.length === order.length
      && sections.every(({ section }, index) => section === order[index])
      && band?.space.before === (bandIndex === 0)
      && band.space.after === (bandIndex === order.length - 1)
      && spaced.every((index) => index === bandIndex);

    if (!isRight) assert.fail(order.map(({ key }) => key).join(", "));
    orders += 1;
  }

  assert.equal(orders, 362_880);
});

test("the products on white touch no blue, so they never get extra space", () => {
  const { sections } = compose([{ key: "products", variant: "grid" }]);

  assert.deepEqual(sections.map(({ space }) => space), [none]);
});

test("a band alone on the page keeps clear of the hero and of the footer", () => {
  const { sections } = compose([{ key: "products", variant: "band" }]);

  assert.deepEqual(sections.map(({ space }) => space), [{ after: true, before: true }]);
});

test("a section without content is not drawn and is not a neighbour", () => {
  const { heroTarget, sections } = compose(
    [
      { key: "categories", variant: "tiles" },
      { key: "products", variant: "band" },
      { key: "articles", variant: "carousel" },
      { key: "faq", variant: "hub" },
    ],
    { categories: [], faqs: [], latestArticles: [] },
  );

  assert.equal(heroTarget, "products");
  assert.deepEqual(sections.map(({ section, space }) => [section.key, space]), [
    ["products", { after: true, before: true }],
  ]);
});

test("the brands need three logos", () => {
  const brandSection: HomeSection[] = [{ key: "brands", variant: "marquee" }];

  assert.equal(compose(brandSection).sections.length, 1);
  assert.equal(compose(brandSection, { brands: landing.brands.slice(0, 2) }).sections.length, 0);
});

test("without any section there is nothing for the arrow to lead to", () => {
  assert.deepEqual(compose([]), { heroTarget: null, sections: [] });
});

test("the default page without data keeps our own sections", () => {
  const { sections } = compose(allSections, {
    brands: [],
    categories: [],
    faqs: [],
    featuredProducts: [],
    latestArticles: [],
  });

  assert.deepEqual(
    sections.map(({ section }) => section.key),
    ["about", "custom-order", "banner", "portfolio"],
  );
});
