import type { PayloadRequest, Where } from "payload";

import { cmsOperations } from "@repo/contracts/cms";
import { legalPageKeys } from "@repo/schema/content/legal-pages";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import type {
  Article,
  ArticleCategory,
} from "../../generated/payload-types";

import { catalogHandlers } from "../catalog/catalog.operations";
import { toMedia } from "../catalog/media-projection";
import { readStoreSettings, type StoreSettings } from "../settings/store-settings";
import { isEmptyRichText } from "./global-kit";
import { readLegalPages } from "./legal-pages";
import { readNavigation } from "./navigation";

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

function articleCardProjection(article: Article, requestURL?: string) {
  return {
    category: articleCategoryProjection(populatedCategory(article.category)),
    excerpt: article.excerpt,
    featuredImage: toMedia(article.featuredImage, requestURL),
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

// A badge is shown only when both its id and its code are set.
function trustBadge(id: string | null, code: string | null,) {
  return id !== null && code !== null ? { code, id, } : null;
}

function trustBadges(trust: StoreSettings["trust"],) {
  return {
    enamad: trustBadge(trust.enamadId, trust.enamadCode,),
    samandehi: trustBadge(trust.samandehiId, trust.samandehiCode,),
  };
}

async function listPublishedArticles(
  req: PayloadRequest,
  input: { categorySlug?: string; page: number; pageSize: number; query?: string },
) {
  const filters: Where[] = [
    { _status: { equals: "published", }, },
    ...(input.categorySlug
      ? [{ "category.slug": { equals: input.categorySlug, }, } satisfies Where]
      : []),
    { "category.active": { equals: true, }, },
    ...(input.query ? [{ title: { contains: input.query, }, } satisfies Where] : []),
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
      readNavigation(req),
      readStoreSettings(req),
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
      navigation,
      storeName: settings.storeName,
      supportEmail: settings.supportEmail,
      supportPhone: settings.supportPhone,
    };
  },

  async getLegalPage({ errors, input, req, }) {
    const pages = await readLegalPages(req,);
    const page = pages[input.key];

    if (isEmptyRichText(page.content,)) throw errors.NOT_FOUND();

    return {
      content: page.content,
      key: input.key,
      seoDescription: page.seoDescription,
      seoTitle: page.seoTitle,
      title: page.title,
      updatedOn: page.updatedOn,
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
      seoDescription: page.seoDescription ?? null,
      seoTitle: page.seoTitle ?? null,
      slug: page.slug,
      title: page.title,
    };
  },

  async getSiteChrome({ req, }) {
    const [categories, navigation, pages, settings] = await Promise.all([
      req.payload.find({
        collection: "categories",
        depth: 0,
        overrideAccess: false,
        pagination: false,
        req,
        sort: "title",
        where: { active: { equals: true, }, },
      },),
      readNavigation(req,),
      readLegalPages(req,),
      readStoreSettings(req,),
    ],);

    return {
      categories: categories.docs.map(({ id, slug, title, },) => ({ id, slug, title, }),),
      legalLinks: legalPageKeys
        .filter((key,) => !isEmptyRichText(pages[key].content,),)
        .map((key,) => ({ key, title: pages[key].title, }),),
      navigation,
      storeName: settings.storeName,
      supportEmail: settings.supportEmail,
      supportPhone: settings.supportPhone,
      trust: trustBadges(settings.trust,),
    };
  },

  async listArticleCategories({ req, }) {
    const result = await req.payload.find({
      collection: "article-categories",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      sort: "title",
      where: { active: { equals: true, }, },
    });

    return result.docs.map(articleCategoryProjection);
  },

  async listArticles({ input, req, }) {
    return listPublishedArticles(req, input);
  },
};
