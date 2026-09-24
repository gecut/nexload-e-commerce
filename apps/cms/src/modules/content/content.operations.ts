import { cmsOperations } from "@repo/contracts/cms";

import { cmsEnv } from "../../lib/env";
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

function articleMediaProjection(
  media: Media | number | null | undefined,
  requestURL?: string,
) {
  if (!media || typeof media === "number" || !media.url) return null;
  const baseUrl = cmsEnv.cdnUrl || requestURL;
  if (!baseUrl) throw new TypeError("CMS operation request URL or CDN_URL is unavailable.");
  return {
    alt: media.alt,
    cardUrl: media.sizes?.card?.url ? new URL(media.sizes.card.url, baseUrl).toString() : null,
    height: media.height ?? null,
    id: media.id,
    largeUrl: media.sizes?.large?.url ? new URL(media.sizes.large.url, baseUrl).toString() : null,
    thumbnailUrl: media.sizes?.thumbnail?.url ? new URL(media.sizes.thumbnail.url, baseUrl).toString() : null,
    url: new URL(media.url, baseUrl).toString(),
    width: media.width ?? null,
  };
}

function articleCardProjection(article: Article, requestURL?: string) {
  return {
    category: articleCategoryProjection(populatedCategory(article.category)),
    excerpt: article.excerpt,
    featuredImage: articleMediaProjection(article.featuredImage, requestURL),
    id: article.id,
    publishedAt: article.publishedAt ?? null,
    slug: article.slug,
    title: article.title,
  };
}

function articleDetailProjection(article: Article, requestURL?: string) {
  const author = article.author;
  return {
    ...articleCardProjection(article, requestURL),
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
    items: result.docs.map((article) => articleCardProjection(article, req.url)),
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
    return articleDetailProjection(article, req.url);
  },

  async getLanding({ req, }) {
    const [navigation, settings, featuredProducts, latestArticles, facets, faqs] = await Promise.all([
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
      listPublishedArticles(req, { page: 1, pageSize: 6, }),
      catalogHandlers.listStorefrontFacets({
        errors: {},
        input: {},
        operation: {
          definition: cmsOperations.catalog.listStorefrontFacets,
          name: "catalog.listStorefrontFacets",
          path: "/commerce/catalog/listStorefrontFacets",
        },
        req,
      }),
      req.payload.find({
        collection: "faqs",
        depth: 0,
        limit: 20,
        overrideAccess: false,
        req,
        sort: "sortOrder",
        where: { published: { equals: true, }, },
      }),
    ]);

    return {
      categories: facets.categories,
      faqs: faqs.docs.map((faq) => ({
        answer: faq.answer,
        category: faq.category,
        id: faq.id,
        question: faq.question,
      })),
      featuredProducts: featuredProducts.items,
      latestArticles: latestArticles.items,
      navigation: (navigation.items ?? []).map((item) => ({
        label: item.label,
        newTab: item.newTab ?? false,
        url: item.url,
      })),
      storeName: settings.storeName,
      supportEmail: settings.supportEmail ?? null,
      supportPhone: settings.supportPhone ?? null,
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
