import assert from "node:assert/strict";
import test from "node:test";

import {
  findDuplicateCandidates,
  isProductPagePath,
  normalizeCandidateText,
  parseHtmlSeo,
  validatePage,
} from "./seo-audit.mjs";

test("product classification excludes category and pagination routes", () => {
  assert.equal(isProductPagePath("/shop/product-slug"), true);
  assert.equal(isProductPagePath("/shop/c/category-slug"), false);
  assert.equal(isProductPagePath("/shop/c/category-slug/page/2"), false);
  assert.equal(isProductPagePath("/shop"), false);
});

test("parseHtmlSeo extracts crawler-facing page contracts", () => {
  const html = `<!doctype html><html><head>
    <title>محصول نمونه | چوبینو</title>
    <meta name="description" content="توضیح نمونه">
    <meta name="robots" content="index, follow">
    <link rel="canonical" href="https://example.com/shop/sample">
    <meta property="og:url" content="https://example.com/shop/sample">
    <meta property="og:image" content="https://example.com/sample.webp">
  </head><body>
    <h1>محصول نمونه</h1><h2>توضیحات</h2>
    <a href="/shop/other">محصول دیگر</a>
    <script type="application/ld+json">{"@type":"Product"}</script>
  </body></html>`;

  assert.deepEqual(parseHtmlSeo(html), {
    title: "محصول نمونه | چوبینو",
    description: "توضیح نمونه",
    robots: "index, follow",
    canonical: "https://example.com/shop/sample",
    openGraphUrl: "https://example.com/shop/sample",
    openGraphImage: "https://example.com/sample.webp",
    headings: [
      { level: 1, text: "محصول نمونه" },
      { level: 2, text: "توضیحات" },
    ],
    internalLinks: ["/shop/other"],
    jsonLd: [{ "@type": "Product" }],
    invalidJsonLdCount: 0,
  });
});

test("normalization groups Persian and whitespace variants", () => {
  assert.equal(normalizeCandidateText("  كاسه‌  چوبي  "), "کاسه چوبی");
});

test("duplicate candidates include exact metadata and numbered slugs", () => {
  const pages = [
    {
      url: "https://example.com/shop/maryam",
      title: "مریم | چوبینو",
      description: "محصول دست ساز",
    },
    {
      url: "https://example.com/shop/maryam-2",
      title: "مریم | چوبینو",
      description: "محصول دست‌ساز",
    },
  ];

  const result = findDuplicateCandidates(pages);

  assert.deepEqual(result.duplicateTitles[0].urls, pages.map((page) => page.url));
  assert.deepEqual(
    result.duplicateDescriptions[0].urls,
    pages.map((page) => page.url),
  );
  assert.deepEqual(result.numberedSlugs, ["https://example.com/shop/maryam-2"]);
});

test("route validation enforces query noindex and canonical parity", () => {
  const defects = validatePage({
    url: "https://example.com/shop?sort=popular",
    status: 200,
    contentType: "text/html",
    robots: "index, follow",
    title: "فروشگاه",
    description: "محصولات",
    canonical: "https://example.com/shop",
    openGraphUrl: "https://example.com/shop/other",
    headings: [{ level: 1, text: "فروشگاه" }],
    invalidJsonLdCount: 0,
  });

  assert.ok(defects.includes("query route is indexable"));
  assert.ok(defects.includes("canonical and OG URL differ"));
});

test("route validation requires complete metadata on indexable HTML", () => {
  const defects = validatePage({
    url: "https://example.com/shop",
    status: 200,
    contentType: "text/html",
    robots: "index, follow",
    title: "",
    description: "",
    canonical: "",
    openGraphUrl: "",
    headings: [{ level: 1, text: "فروشگاه" }],
    invalidJsonLdCount: 0,
  });

  assert.ok(defects.includes("indexable page has no title"));
  assert.ok(defects.includes("indexable page has no description"));
  assert.ok(defects.includes("indexable page has no canonical"));
  assert.ok(defects.includes("indexable page has no OG URL"));
});
