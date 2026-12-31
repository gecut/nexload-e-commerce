import type { Metadata, MetadataRoute } from "next";

import assert from "node:assert/strict";
import test from "node:test";

import { shopIdentity } from "@repo/contracts/shop-identity";
import {
  resolveRobots,
  resolveSitemap,
} from "next/dist/build/webpack/loaders/metadata/resolve-route-data";

// Snapshot of the metadata, sitemap and robots output recorded from the
// hand-written implementation before the @nexload-sdk/seo swap (plan P6-T4
// step 2). The expected values below are literals: never edit them to fit a
// new implementation. Changed on purpose since then: products and categories
// take their search title and description from the panel (shop features spec,
// 2026-12-27), and the automatic texts stay as recorded when those are empty. The name
// of the shop is read from shopIdentity, because every shop made from this template has its own.

type ModuleMocker = {
  module: (specifier: string, factory: () => Record<string, unknown>) => void;
};

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = (await import(bunTestSpecifier)) as { mock: ModuleMocker };

const storeDescriptionSuffix = `در ${shopIdentity.name}؛ مشاهده مدل‌ها، موجودی و قیمت تکی و تعدادی.`;

const feltHatImage = {
  alt: "کلاه شاپو نمدی مشکی",
  height: 800,
  id: 11,
  url: "https://cms.shop.example/api/media/file/felt-hat.webp",
  width: 800,
};

const productBase = {
  asOf: "2026-12-27T08:00:00.000Z",
  brand: null,
  categories: [],
  description: null,
  gallery: [],
  hasTierPricing: false,
  inStock: true,
  priceChange: null,
  prices: {
    basePrice: null,
    discountPercent: null,
    maximumPrice: 1_250_000,
    minimumPrice: 1_250_000,
    minimumTierPrice: null,
    quantityPrices: [],
  },
  stockAlertsOffered: false,
  tags: [],
  variants: [
    {
      active: true,
      id: 31,
      price: 1_250_000,
      pricingTiers: [],
      sale: null,
      sku: "FELT-BLK-58",
      stockQuantity: 4,
      title: "مشکی ۵۸",
    },
  ],
};

const productWithSeo = {
  ...productBase,
  brand: { id: 3, logo: null, slug: "borsalino", title: "بورسالینو" },
  id: 1,
  image: feltHatImage,
  seoDescription: "خرید کلاه شاپو نمدی مشکی با ارسال سریع.",
  seoTitle: "کلاه شاپو نمدی مشکی | خرید آنلاین",
  slug: "felt-fedora",
  title: "کلاه شاپو نمدی",
};

const productWithoutSeo = {
  ...productBase,
  id: 2,
  image: null,
  seoDescription: null,
  seoTitle: null,
  slug: "wool-beanie",
  title: "کلاه بافتنی پشمی",
};

const articleBase = {
  category: { description: null, id: 5, slug: "guides", title: "راهنما" },
  content: null,
  excerpt: "چطور اندازه سر را درست اندازه بگیریم.",
  publishedAt: "2026-11-01T08:00:00.000Z",
};

const articleWithSeo = {
  ...articleBase,
  author: { displayName: "سارا محمدی", id: 9 },
  featuredImage: {
    alt: "متر خیاطی دور کلاه",
    height: 630,
    id: 12,
    url: "https://cms.shop.example/api/media/file/measure.webp",
    width: 1200,
  },
  id: 21,
  seoDescription: "راهنمای کامل اندازه‌گیری سر برای خرید کلاه.",
  seoTitle: "راهنمای اندازه کلاه",
  slug: "hat-size-guide",
  title: "اندازه کلاه خود را بدانید",
};

const articleWithoutSeo = {
  ...articleBase,
  author: null,
  featuredImage: null,
  id: 22,
  seoDescription: null,
  seoTitle: null,
  slug: "hat-care",
  title: "نگهداری از کلاه نمدی",
};

const categories = [
  {
    description: "کلاه‌های فدورا با لبه پهن.",
    id: 41,
    image: null,
    seoDescription: null,
    seoTitle: null,
    slug: "fedora",
    title: "فدورا",
  },
  {
    description: null,
    id: 42,
    image: null,
    // A cleared panel field can be an empty text as well as null.
    seoDescription: "",
    seoTitle: "",
    slug: "کلاه-بافتنی",
    title: "کلاه بافتنی",
  },
  {
    description: "کلاه‌های لبه‌دار.",
    id: 43,
    image: null,
    seoDescription: "خرید کلاه کپ با ارسال سریع.",
    seoTitle: "خرید کلاه کپ",
    slug: "cap",
    title: "کپ",
  },
];

const products = new Map<string, unknown>([
  [productWithSeo.slug, productWithSeo],
  [productWithoutSeo.slug, productWithoutSeo],
]);
const articles = new Map<string, unknown>([
  [articleWithSeo.slug, articleWithSeo],
  [articleWithoutSeo.slug, articleWithoutSeo],
]);
const catalogPages = [[productWithSeo], [productWithoutSeo]];

mock.module("server-only", () => ({}));
const realNextServer = await import("next/server");
mock.module("next/server", () => ({ ...realNextServer, connection: () => Promise.resolve() }));
// The robots and sitemap mounts load the site-chrome server door, whose root layout calls the Next.js font loader.
mock.module("next/font/google", () => ({ Vazirmatn: () => ({ variable: "" }) }));
mock.module("./env.constants.server", () => ({
  webEnv: {
    cmsUrl: "https://cms.shop.example",
    nodeEnv: "test",
    // Keeps webEnv complete, because this mock replaces the whole object.
    revalidationSecret: "s".repeat(32),
    siteUrl: "https://shop.example",
  },
}));
mock.module("@/modules/catalog/storefront.service.server", () => ({
  getListing: async () => null,
  getStoredListing: async () => null,
  getCatalog: async ({ page = 1 }: { page?: number }) => ({
    items: catalogPages[page - 1] ?? [],
    totalPages: catalogPages.length,
  }),
  getCatalogFacets: async () => ({
    brands: [],
    categories,
    hasSale: false,
    priceRange: { maximumPrice: 0, minimumPrice: 0 },
    tags: [],
  }),
  getProduct: async (slug: string) => products.get(slug) ?? null,
}));
mock.module("@/modules/content/cms-reads.service.server", () => ({
  getArticle: async (slug: string) => articles.get(slug) ?? null,
  getArticleCategories: async () => [],
  getArticles: async ({ page = 1 }: { page?: number }) => ({
    items: page === 1 ? [articleWithSeo, articleWithoutSeo] : [],
    totalPages: 1,
  }),
  getContentPage: async () => null,
  searchArticles: async () => ({ items: [], totalPages: 1 }),
  getLandingData: async () => null,
  getLandingPreview: async () => ({ state: "unavailable" }),
  getLegalPage: async () => null,
  getSiteChrome: async () => ({
    contactChannels: [
      {
        handle: "sampleshop",
        href: "https://instagram.com/sampleshop",
        kind: "instagram",
        label: "اینستاگرام",
        placements: ["footer"],
      },
      {
        handle: "sampleshop",
        href: "https://t.me/sampleshop",
        kind: "telegram",
        label: "تلگرام",
        placements: [],
      },
    ],
  }),
}));
const realProductPage = await import("@/modules/catalog/product.page.server");
mock.module("@/modules/catalog/product.page.server", () => ({
  ...realProductPage,
  ProductPage: () => null,
}));
const realPostPage = await import("@/modules/articles/post.page.server");
mock.module("@/modules/articles/post.page.server", () => ({
  ...realPostPage,
  BlogPostPage: () => null,
}));

type GenerateMetadata = (props: {
  params: Promise<{ slug: string }>;
}) => Promise<Metadata>;

const productRoute = (await import("@/app/(storefront)/shop/[slug]/page")) as {
  generateMetadata: GenerateMetadata;
};
const blogRoute = (await import("@/app/(storefront)/blogs/[slug]/page")) as {
  generateMetadata: GenerateMetadata;
};
const { listingMetadata } =
  await import("@/modules/catalog/metadata.service.server");
const { default: sitemap } = await import("@/app/sitemap");
const { default: robots } = await import("@/app/robots");

// Drops keys whose value is `undefined`; Next.js treats a missing key and an
// `undefined` key the same way.
function plain(value: unknown): unknown {
  return value === undefined
    ? undefined
    : (JSON.parse(JSON.stringify(value)) as unknown);
}

function snapshotKeys(metadata: Metadata) {
  const openGraph = metadata.openGraph as Record<string, unknown> | undefined;

  return {
    canonical: plain(metadata.alternates?.canonical),
    description: plain(metadata.description),
    openGraphDescription: plain(openGraph?.description),
    openGraphImages: plain(openGraph?.images),
    openGraphTitle: plain(openGraph?.title),
    openGraphType: plain(openGraph?.type),
    openGraphUrl: plain(openGraph?.url),
    robots: plain(metadata.robots),
    title: plain(metadata.title),
    twitter: plain(metadata.twitter),
  };
}

async function routeMetadata(
  route: { generateMetadata: GenerateMetadata },
  slug: string,
) {
  return route.generateMetadata({ params: Promise.resolve({ slug }) });
}

test("product metadata takes the seoTitle and seoDescription of the panel", async () => {
  const description = "خرید کلاه شاپو نمدی مشکی با ارسال سریع.";
  const title = "کلاه شاپو نمدی مشکی | خرید آنلاین";

  assert.deepEqual(
    snapshotKeys(await routeMetadata(productRoute, "felt-fedora")),
    {
      canonical: "/shop/felt-fedora",
      description,
      openGraphDescription: description,
      openGraphImages: [
        {
          alt: "کلاه شاپو نمدی مشکی",
          url: "https://cms.shop.example/api/media/file/felt-hat.webp",
        },
      ],
      openGraphTitle: title,
      openGraphType: "website",
      openGraphUrl: "/shop/felt-fedora",
      robots: undefined,
      title,
      twitter: {
        card: "summary_large_image",
        description,
        images: ["https://cms.shop.example/api/media/file/felt-hat.webp"],
        title,
      },
    },
  );
});

test("product metadata without seo fields matches the recorded snapshot", async () => {
  const description = `کلاه بافتنی پشمی ${storeDescriptionSuffix}`;

  assert.deepEqual(
    snapshotKeys(await routeMetadata(productRoute, "wool-beanie")),
    {
      canonical: "/shop/wool-beanie",
      description,
      openGraphDescription: description,
      openGraphImages: undefined,
      openGraphTitle: "کلاه بافتنی پشمی",
      openGraphType: "website",
      openGraphUrl: "/shop/wool-beanie",
      robots: undefined,
      title: "کلاه بافتنی پشمی",
      twitter: { card: "summary", description, title: "کلاه بافتنی پشمی" },
    },
  );
});

test("article metadata with seoTitle and seoDescription matches the recorded snapshot", async () => {
  assert.deepEqual(
    snapshotKeys(await routeMetadata(blogRoute, "hat-size-guide")),
    {
      canonical: "/blogs/hat-size-guide",
      description: "راهنمای کامل اندازه‌گیری سر برای خرید کلاه.",
      openGraphDescription: "راهنمای کامل اندازه‌گیری سر برای خرید کلاه.",
      openGraphImages: [
        {
          alt: "متر خیاطی دور کلاه",
          url: "https://cms.shop.example/api/media/file/measure.webp",
        },
      ],
      openGraphTitle: "راهنمای اندازه کلاه",
      openGraphType: "article",
      openGraphUrl: "/blogs/hat-size-guide",
      robots: undefined,
      title: "راهنمای اندازه کلاه",
      twitter: {
        card: "summary_large_image",
        description: "راهنمای کامل اندازه‌گیری سر برای خرید کلاه.",
        images: ["https://cms.shop.example/api/media/file/measure.webp"],
        title: "راهنمای اندازه کلاه",
      },
    },
  );
});

test("article metadata without seo fields matches the recorded snapshot", async () => {
  assert.deepEqual(snapshotKeys(await routeMetadata(blogRoute, "hat-care")), {
    canonical: "/blogs/hat-care",
    description: "چطور اندازه سر را درست اندازه بگیریم.",
    openGraphDescription: "چطور اندازه سر را درست اندازه بگیریم.",
    openGraphImages: undefined,
    openGraphTitle: "نگهداری از کلاه نمدی",
    openGraphType: "article",
    openGraphUrl: "/blogs/hat-care",
    robots: undefined,
    title: "نگهداری از کلاه نمدی",
    twitter: {
      card: "summary",
      description: "چطور اندازه سر را درست اندازه بگیریم.",
      title: "نگهداری از کلاه نمدی",
    },
  });
});

test("category metadata on page 2 matches the recorded snapshot", async () => {
  assert.deepEqual(
    snapshotKeys(await listingMetadata({ category: "fedora", page: 2 })),
    {
      canonical: "/shop/c/fedora/page/2",
      description: "کلاه‌های فدورا با لبه پهن.",
      openGraphDescription: undefined,
      openGraphImages: undefined,
      openGraphTitle: undefined,
      openGraphType: undefined,
      openGraphUrl: undefined,
      robots: undefined,
      title: "فدورا - صفحه ۲",
      twitter: undefined,
    },
  );
});

test("category metadata takes the seoTitle and seoDescription of the panel, with the page number after them", async () => {
  const first = await listingMetadata({ category: "cap", page: 1 });
  const second = await listingMetadata({ category: "cap", page: 2 });

  assert.equal(first.title, "خرید کلاه کپ");
  assert.equal(first.description, "خرید کلاه کپ با ارسال سریع.");
  assert.equal(second.title, "خرید کلاه کپ - صفحه ۲");
});

test("a category without texts of its own gets the automatic ones", async () => {
  assert.deepEqual(
    snapshotKeys(
      await listingMetadata({ category: "کلاه-بافتنی", page: 1 }),
    ),
    {
      canonical:
        "/shop/c/%DA%A9%D9%84%D8%A7%D9%87-%D8%A8%D8%A7%D9%81%D8%AA%D9%86%DB%8C",
      description:
        "محصولات دسته کلاه بافتنی با موجودی واقعی و قیمت تکی و تعدادی شفاف.",
      openGraphDescription: undefined,
      openGraphImages: undefined,
      openGraphTitle: undefined,
      openGraphType: undefined,
      openGraphUrl: undefined,
      robots: undefined,
      title: "کلاه بافتنی",
      twitter: undefined,
    },
  );
});

const expectedSitemapUrls = [
  "https://shop.example/",
  "https://shop.example/shop",
  "https://shop.example/blogs",
  "https://shop.example/about-us",
  "https://shop.example/contact",
  "https://shop.example/cooperation",
  "https://shop.example/shop/felt-fedora",
  "https://shop.example/shop/wool-beanie",
  "https://shop.example/blogs/hat-size-guide",
  "https://shop.example/blogs/hat-care",
  "https://shop.example/shop/c/fedora",
  "https://shop.example/shop/c/%DA%A9%D9%84%D8%A7%D9%87-%D8%A8%D8%A7%D9%81%D8%AA%D9%86%DB%8C",
  "https://shop.example/shop/c/cap",
];

test("sitemap lists the recorded URLs in the recorded order", async () => {
  const entries: MetadataRoute.Sitemap = await sitemap();

  assert.deepEqual(
    entries.map((entry) => entry.url),
    expectedSitemapUrls,
  );
  assert.equal(
    resolveSitemap(entries),
    resolveSitemap(expectedSitemapUrls.map((url) => ({ url }))),
  );
});

test("robots.txt matches the recorded text", async () => {
  assert.equal(
    resolveRobots(await robots()),
    [
      "User-Agent: *",
      "Allow: /",
      "Disallow: /api/",
      "Disallow: /auth",
      "Disallow: /cart",
      "Disallow: /checkout",
      "Disallow: /payment",
      "Disallow: /preview/",
      "Disallow: /profile",
      "",
      "Sitemap: https://shop.example/sitemap.xml",
      "",
    ].join("\n"),
  );
});

const {
  articleJsonLd, articleMetadata, contentPageMetadata, getSeoSite, productJsonLd, productMetadata,
} =
  await import("./seo.service.server");

test("productJsonLd gives an escaped Product without a price offer", async () => {
  const jsonLd = productJsonLd(
    { ...productWithSeo, title: "کلاه </script><b>" },
    await getSeoSite(),
  );

  assert.ok(jsonLd);
  assert.equal(jsonLd.includes("</script"), false);
  // The panel title is for search results; the product keeps its own name in the JSON-LD.
  assert.equal(jsonLd.includes("IRR"), false);

  const graph = (
    JSON.parse(jsonLd) as { "@graph": Array<Record<string, unknown>> }
  )["@graph"];
  const product = graph.find((node) => node["@type"] === "Product");

  assert.ok(product);
  assert.equal(product.offers, undefined);
  assert.equal(product.name, "کلاه </script><b>");
  assert.deepEqual(product.image, [
    "https://cms.shop.example/api/media/file/felt-hat.webp",
  ]);
});

test("the JSON-LD names the brand, escaped, and a product without a brand has none", async () => {
  const site = await getSeoSite();
  const productNode = (jsonLd: string | null) =>
    (JSON.parse(jsonLd ?? "{}") as { "@graph": Array<Record<string, unknown>> })["@graph"]
      .find((node) => node["@type"] === "Product");
  const title = 'کلاه & "بورسا" </script><b>';
  const jsonLd = productJsonLd({ ...productWithSeo, brand: { title } }, site);

  assert.equal(/<|>|&/.test(jsonLd ?? "<"), false);
  assert.deepEqual(productNode(jsonLd)?.brand, { "@type": "Brand", name: title });
  assert.equal(productNode(productJsonLd(productWithoutSeo, site))?.brand, undefined);
});

test("productMetadata adds only metadataBase and two keys of the site next to the recorded keys", async () => {
  const metadata = productMetadata(productWithoutSeo, await getSeoSite());
  const openGraph = metadata.openGraph as Record<string, unknown>;

  assert.deepEqual(Object.keys(metadata).sort(), [
    "alternates",
    "description",
    "metadataBase",
    "openGraph",
    "title",
    "twitter",
  ]);
  assert.equal(String(metadata.metadataBase), "https://shop.example/");
  assert.equal(openGraph.siteName, shopIdentity.name);
  assert.equal(openGraph.locale, "fa_IR");
});

test("an article gets Article JSON-LD and publish times when the author is known", async () => {
  const site = await getSeoSite();
  const jsonLd = articleJsonLd(articleWithSeo, site);
  const metadata = articleMetadata(articleWithSeo, site);
  const openGraph = metadata.openGraph as Record<string, unknown>;

  assert.equal(openGraph.publishedTime, "2026-11-01T08:00:00.000Z");
  assert.equal(openGraph.modifiedTime, "2026-11-01T08:00:00.000Z");
  assert.ok(jsonLd);

  const graph = (
    JSON.parse(jsonLd) as { "@graph": Array<Record<string, unknown>> }
  )["@graph"];
  const article = graph.find((node) => node["@type"] === "Article");

  assert.ok(article);
  assert.equal(article.headline, "راهنمای اندازه کلاه");
  assert.equal(article.datePublished, "2026-11-01T08:00:00.000Z");
});

test("articleJsonLd without an author has no Article node", async () => {
  const jsonLd = articleJsonLd(articleWithoutSeo, await getSeoSite());
  const graph = (
    JSON.parse(jsonLd ?? "{}") as { "@graph": Array<Record<string, unknown>> }
  )["@graph"];

  assert.deepEqual(
    graph.map((node) => node["@type"]),
    ["Organization", "WebSite"],
  );
});

test("contentPageMetadata uses the seo title over the title and canonicalizes the page path", async () => {
  const metadata = contentPageMetadata(
    {
      id: "terms",
      path: "/terms",
      seoDescription: "شرایط خرید",
      seoTitle: "قوانین فروشگاه",
      title: "قوانین و مقررات",
    },
    await getSeoSite(),
  );

  assert.equal(metadata.title, "قوانین فروشگاه");
  assert.equal(metadata.description, "شرایط خرید");
  assert.equal(metadata.alternates?.canonical, "/terms");
  assert.deepEqual(
    metadata.openGraph && {
      type: "type" in metadata.openGraph ? metadata.openGraph.type : undefined,
      url: metadata.openGraph.url,
    },
    { type: "website", url: "/terms" },
  );
});

test("contentPageMetadata falls back to the title when the seo title is empty", async () => {
  const metadata = contentPageMetadata(
    {
      id: "about",
      path: "/about",
      seoDescription: null,
      seoTitle: "",
      title: "درباره",
    },
    await getSeoSite(),
  );

  assert.equal(metadata.title, "درباره");
});

test("the organization lists the shown social channels as sameAs", async () => {
  const { getStorefrontSeoSite } =
    await import("@/modules/content/seo-site.service.server");
  const site = await getStorefrontSeoSite();
  const jsonLd = productJsonLd(productWithSeo, site);
  const organization = (
    JSON.parse(jsonLd ?? "{}") as { "@graph": Array<Record<string, unknown>> }
  )["@graph"].find((node) => node["@type"] === "Organization");

  assert.deepEqual(site.organization.sameAs, [
    "https://instagram.com/sampleshop",
  ]);
  assert.deepEqual(organization?.sameAs, ["https://instagram.com/sampleshop"]);
});
