import assert from "node:assert/strict";
import test from "node:test";

import {
  articleCardProjectionSchema,
  articleCategoryProjectionSchema,
  articleDetailProjectionSchema,
  cmsOperations
} from "./index";

const category = {
  description: "راهنمای انتخاب و نگهداری محصول",
  id: 4,
  slug: "guides",
  title: "راهنماها",
};

const articleCard = {
  category,
  excerpt: "خلاصه مقاله",
  featuredImage: {
    alt: "تصویر مقاله",
    height: 800,
    id: 7,
    url: "https://cdn.example.com/article.webp",
    width: 1200,
  },
  id: 12,
  publishedAt: "2026-08-23T10:00:00.000Z",
  slug: "choosing-a-product",
  title: "راهنمای انتخاب محصول",
};

test(
  "defines public article category, card, and detail projections", () => {
    assert.deepEqual(
      articleCategoryProjectionSchema.parse({ ...category, active: true, }), category
    );
    assert.deepEqual(
      articleCardProjectionSchema.parse({ ...articleCard, publishedBy: 2, }), articleCard
    );

    const detail = articleDetailProjectionSchema.parse({
      ...articleCard,
      author: { displayName: "نویسنده تست", id: 2, role: "admin", },
      content: { root: { children: [], type: "root", }, },
      publishedBy: 2,
      seoDescription: "توضیحات موتور جست‌وجو",
      seoTitle: "عنوان موتور جست‌وجو",
    });

    assert.deepEqual(
      detail.author, { displayName: "نویسنده تست", id: 2, }
    );
    assert.equal(
      "publishedBy" in detail, false
    );
  }
);

test(
  "defines paginated article CMS operations and adds latest articles to landing", () => {
    assert.deepEqual(
      cmsOperations.content.listArticles.input.parse({ categorySlug: "guides", }), {
        categorySlug: "guides",
        page: 1,
        pageSize: 24,
      }
    );
    assert.deepEqual(
      cmsOperations.content.getArticle.input.parse({ slug: "choosing-a-product", }), { slug: "choosing-a-product", }
    );

    const listing = cmsOperations.content.listArticles.output.parse({
      items: [articleCard],
      page: 1,
      pageSize: 24,
      totalItems: 1,
      totalPages: 1,
    });
    assert.equal(
      listing.items.length, 1
    );

    const landing = cmsOperations.content.getLanding.output.parse({
      featuredProducts: [],
      latestArticles: [articleCard],
      navigation: [],
      storeName: "فروشگاه تست",
    });
    assert.equal(
      landing.latestArticles.length, 1
    );
  }
);
