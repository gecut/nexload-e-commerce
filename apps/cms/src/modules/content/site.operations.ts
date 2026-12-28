import type { cmsOperations } from "@repo/contracts/cms";

import { legalPageKeys } from "@repo/schema/content/legal-pages";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { toMedia } from "@/modules/catalog";
import { readStoreSettings, type StoreSettings } from "@/modules/settings";
import { relationId } from "@/shared/lib";

import { listPublishedArticles } from "./_article-listing.service";
import { articleCategoryProjection, articleDetailProjection } from "./_article.mapper";
import { getLanding } from "./_landing.operations";
import { readContactChannels } from "./contact-channels.service";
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

// One entry per non-empty line, trimmed; null reads as no lines.
function textLines(text: string | null,): string[] {
  return (text ?? "").split(/\r?\n/u,).map((line,) => line.trim(),).filter((line,) => line !== "",);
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

  getLanding,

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
      bannerText: channels.bannerText,
      contactChannels: channels.channels,
      legalLinks: legalPageKeys
        .filter((key,) => !isEmptyRichText(pages[key].content,),)
        .map((key,) => ({ key, title: pages[key].title, }),),
      navigation,
      productPage: {
        careGuide: textLines(settings.productPage.careGuide,),
        purchaseNotes: textLines(settings.productPage.purchaseNotes,),
      },
      storeName: settings.storeName,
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
