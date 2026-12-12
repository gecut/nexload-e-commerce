import type { PayloadRequest, Where } from "payload";

import { cmsOperations } from "@repo/contracts/cms";
import { legalPageKeys } from "@repo/schema/content/legal-pages";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { catalogHandlers, toMedia } from "@/modules/catalog";
import { readStoreSettings, type StoreSettings } from "@/modules/settings";
import { relationId } from "@/shared/lib";

import {
  articleCardProjection,
  articleCategoryProjection,
  articleDetailProjection,
} from "./_article.mapper";
import { type ContactChannel, readContactChannels } from "./contact-channels.service";
import { readLegalPages } from "./legal-pages.service";
import { isEmptyRichText } from "./managed-global.service";
import { readNavigation } from "./navigation.service";

type ContentHandlers = CMSOperationHandlers<typeof cmsOperations>["content"];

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

// The contract still carries one support phone and email until the storefront reads the channels:
// the handle of the first valid phone and email channel, or null.
function supportContacts(channels: ContactChannel[],) {
  return {
    supportEmail: channels.find((channel,) => channel.kind === "email",)?.handle ?? null,
    supportPhone: channels.find((channel,) => channel.kind === "phone",)?.handle ?? null,
  };
}

// One entry per non-empty line, trimmed; null reads as no lines.
function textLines(text: string | null,): string[] {
  return (text ?? "").split(/\r?\n/u,).map((line,) => line.trim(),).filter((line,) => line !== "",);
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
    const [navigation, settings, channels, featuredProducts, latestArticles, facets, faqs] = await Promise.all([
      readNavigation(req),
      readStoreSettings(req),
      readContactChannels(req),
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
      categories: facets.categories.filter((category) => category.showOnHome),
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
      ...supportContacts(channels,),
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
    const [categories, navigation, pages, settings, channels] = await Promise.all([
      req.payload.find({
        collection: "categories",
        depth: 1,
        overrideAccess: false,
        pagination: false,
        req,
        sort: ["sortOrder", "title"],
        where: { active: { equals: true, }, },
      },),
      readNavigation(req,),
      readLegalPages(req,),
      readStoreSettings(req,),
      readContactChannels(req,),
    ],);

    return {
      categories: categories.docs.map(({ id, image, parent, slug, title, },) => ({
        id,
        image: toMedia(image, req.url,),
        parentId: parent == null ? null : relationId(parent,),
        slug,
        title,
      }),),
      legalLinks: legalPageKeys
        .filter((key,) => !isEmptyRichText(pages[key].content,),)
        .map((key,) => ({ key, title: pages[key].title, }),),
      navigation,
      productPage: {
        careGuide: textLines(settings.productPage.careGuide,),
        purchaseNotes: textLines(settings.productPage.purchaseNotes,),
      },
      storeName: settings.storeName,
      ...supportContacts(channels,),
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
