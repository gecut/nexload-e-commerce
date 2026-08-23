import assert from "node:assert/strict";
import test from "node:test";

import { contentHandlers } from "./content.operations";

const article = {
  _status: "published",
  author: { firstName: "مریم", id: 9, lastName: "کاظمی", },
  category: {
    active: true,
    description: "فناوری فروشگاه",
    id: 3,
    slug: "commerce",
    title: "تجارت الکترونیک",
  },
  content: { root: { children: [], type: "root", }, },
  excerpt: "خلاصه مقاله",
  featuredImage: {
    alt: "تصویر مقاله",
    height: 640,
    id: 4,
    url: "https://example.com/article.jpg",
    width: 960,
  },
  id: 12,
  publishedAt: "2026-08-23T10:00:00.000Z",
  seoDescription: null,
  seoTitle: "عنوان سئو",
  slug: "article-slug",
  title: "عنوان مقاله",
};

test("listArticles uses one paginated published query sorted by publication date", async () => {
  const calls: unknown[] = [];
  const req = {
    payload: {
      find: async (options: unknown) => {
        calls.push(options);
        return {
          docs: [article],
          page: 2,
          totalDocs: 21,
          totalPages: 3,
        };
      },
    },
  };

  const result = await contentHandlers.listArticles?.({
    input: { categorySlug: "commerce", page: 2, pageSize: 10, },
    req,
  } as never);

  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], {
    collection: "articles",
    depth: 1,
    limit: 10,
    overrideAccess: false,
    page: 2,
    req,
    sort: ["-publishedAt", "-id"],
    where: {
      and: [
        { _status: { equals: "published", }, },
        { "category.slug": { equals: "commerce", }, },
        { "category.active": { equals: true, }, },
      ],
    },
  });
  assert.deepEqual(result, {
    items: [{
      category: {
        description: "فناوری فروشگاه",
        id: 3,
        slug: "commerce",
        title: "تجارت الکترونیک",
      },
      excerpt: "خلاصه مقاله",
      featuredImage: {
        alt: "تصویر مقاله",
        height: 640,
        id: 4,
        url: "https://example.com/article.jpg",
        width: 960,
      },
      id: 12,
      publishedAt: "2026-08-23T10:00:00.000Z",
      slug: "article-slug",
      title: "عنوان مقاله",
    }],
    page: 2,
    pageSize: 10,
    totalItems: 21,
    totalPages: 3,
  });
});

test("getArticle maps populated public detail without exposing publisher internals", async () => {
  const req = {
    payload: {
      find: async () => ({ docs: [article], }),
    },
  };
  const result = await contentHandlers.getArticle?.({
    errors: { NOT_FOUND: () => new Error("NOT_FOUND"), },
    input: { slug: "article-slug", },
    req,
  } as never);

  assert.deepEqual(result, {
    author: { displayName: "مریم کاظمی", id: 9, },
    category: {
      description: "فناوری فروشگاه",
      id: 3,
      slug: "commerce",
      title: "تجارت الکترونیک",
    },
    content: article.content,
    excerpt: "خلاصه مقاله",
    featuredImage: {
      alt: "تصویر مقاله",
      height: 640,
      id: 4,
      url: "https://example.com/article.jpg",
      width: 960,
    },
    id: 12,
    publishedAt: "2026-08-23T10:00:00.000Z",
    seoDescription: null,
    seoTitle: "عنوان سئو",
    slug: "article-slug",
    title: "عنوان مقاله",
  });
});
