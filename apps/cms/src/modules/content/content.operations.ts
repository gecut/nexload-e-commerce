import { cmsOperations } from "@repo/contracts/cms";

import { catalogHandlers } from "../catalog/catalog.operations";

import type {
  Article,
  ArticleCategory,
  Media,
} from "../../generated/payload-types";
import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";
import type { PayloadRequest, Where } from "payload";

type ContentHandlers = CMSOperationHandlers<typeof cmsOperations>["content"];

function populatedCategory(value: Article["category"]): ArticleCategory {
  if (typeof value === "number") {
    throw new TypeError("Article category was not populated.");
  }
  return value;
}

function articleCategoryProjection(category: ArticleCategory) {
  return {
    description: category.description ?? null,
    id: category.id,
    slug: category.slug,
    title: category.title,
  };
}

function articleMediaProjection(media: Media | number | null | undefined) {
  if (!media || typeof media === "number" || !media.url) return null;
  return {
    alt: media.alt,
    height: media.height ?? null,
    id: media.id,
    url: media.url,
    width: media.width ?? null,
  };
}

function articleCardProjection(article: Article) {
  return {
    category: articleCategoryProjection(populatedCategory(article.category)),
    excerpt: article.excerpt,
    featuredImage: articleMediaProjection(article.featuredImage),
    id: article.id,
    publishedAt: article.publishedAt ?? null,
    slug: article.slug,
    title: article.title,
  };
}

function articleDetailProjection(article: Article) {
  const author = article.author;
  return {
    ...articleCardProjection(article),
    author: !author || typeof author === "number"
      ? null
      : {
        displayName: `${author.firstName} ${author.lastName}`.trim(),
        id: author.id,
      },
    content: article.content,
    seoDescription: article.seoDescription ?? null,
    seoTitle: article.seoTitle ?? null,
  };
}

async function listPublishedArticles(
  req: PayloadRequest,
  input: { categorySlug?: string; page: number; pageSize: number },
) {
  const filters: Where[] = [
    { _status: { equals: "published", }, },
    ...(input.categorySlug
      ? [{ "category.slug": { equals: input.categorySlug, }, } satisfies Where]
      : []),
    { "category.active": { equals: true, }, },
  ];
  const result = await req.payload.find({
    collection: "articles",
    depth: 1,
    limit: input.pageSize,
    overrideAccess: false,
    page: input.page,
    req,
    sort: ["-publishedAt", "-id"],
    where: { and: filters, },
  });
  return {
    items: result.docs.map(articleCardProjection),
    page: result.page ?? input.page,
    pageSize: input.pageSize,
    totalItems: result.totalDocs,
    totalPages: result.totalPages,
  };
}

export const contentHandlers: ContentHandlers = {
  async getArticle({ errors, input, req, }) {
    const result = await req.payload.find({
      collection: "articles",
      depth: 1,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { slug: { equals: input.slug, }, },
          { _status: { equals: "published", }, },
          { "category.active": { equals: true, }, }
        ],
      },
    });
    const article = result.docs[0];
    if (!article) throw errors.NOT_FOUND();
    return articleDetailProjection(article);
  },

  async getLanding({ req, }) {
    const [navigation, settings, featuredProducts, latestArticles] = await Promise.all([
      req.payload.findGlobal({
        depth: 0,
        overrideAccess: false,
        req,
        slug: "navigation",
      }),
      req.payload.findGlobal({
        depth: 0,
        overrideAccess: false,
        req,
        slug: "store-settings",
      }),
      catalogHandlers.listStorefrontProducts({
        errors: {},
        input: {
          page: 1,
          pageSize: 8,
          sort: "newest",
          tags: [],
        },
        operation: {
          definition: cmsOperations.catalog.listStorefrontProducts,
          name: "catalog.listStorefrontProducts",
          path: "/commerce/catalog/listStorefrontProducts",
        },
        req,
      }),
      listPublishedArticles(req, { page: 1, pageSize: 6, })
    ]);

    return {
      featuredProducts: featuredProducts.items,
      latestArticles: latestArticles.items,
      navigation: (navigation.items ?? []).map((item) => ({
        label: item.label,
        newTab: item.newTab ?? false,
        url: item.url,
      })),
      storeName: settings.storeName,
    };
  },

  async getPage({ errors, input, req, }) {
    const result = await req.payload.find({
      collection: "pages",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { slug: { equals: input.slug, }, },
          { _status: { equals: "published", }, }
        ],
      },
    });
    const page = result.docs[0];
    if (!page) throw errors.NOT_FOUND();

    return {
      content: page.content,
      slug: page.slug,
      title: page.title,
    };
  },

  async listArticles({ input, req, }) {
    return listPublishedArticles(req, input);
  },
};
