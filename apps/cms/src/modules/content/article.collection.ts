import type { Access, CollectionConfig, Where } from "payload";

import { articleEntity } from "@repo/schema/content/article";

import { articleTags, revalidator } from "@/modules/integration";
import {
  configureRichTextEditor,
  isService,
  isStaff,
  staffOnly,
  storefrontPreview,
} from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { rejectReservedArticleSlug } from "./_reserved-slug.before-validate";
import { articlePublicationHooks } from "./article-publication.before-change";

const articleFields = payloadFields(articleEntity).all();

for (const field of articleFields) {
  if ("name" in field && field.name === "publishedAt" && field.type === "date") {
    field.index = true;
  }
}

const publishedWithActiveCategoryOrStaff: Access = ({ req, }) => {
  if (isStaff(req.user) || isService(req.user, "content:read")) return true;
  const filters: Where[] = [
    { _status: { equals: "published", }, },
    { "category.active": { equals: true, }, }
  ];

  return { and: filters, };
};

export const Articles: CollectionConfig = {
  slug: "articles",
  labels: { plural: "مقاله‌ها", singular: "مقاله", },
  defaultSort: "-publishedAt",
  access: {
    create: staffOnly,
    delete: staffOnly,
    read: publishedWithActiveCategoryOrStaff,
    update: staffOnly,
  },
  admin: {
    description: "مقاله‌های سایت. تا وقتی مقاله را منتشر نکنید، مشتری آن را نمی‌بیند.",
    preview: storefrontPreview("/blogs"),
    useAsTitle: "title",
  },
  fields: configureRichTextEditor(
    articleFields,
    "content",
    "long",
  ),
  hooks: {
    ...articlePublicationHooks,
    ...revalidator.hooks("articles", {
      tags: ({ doc, previousDoc, },) => articleTags(doc, previousDoc,),
    },),
    beforeValidate: [rejectReservedArticleSlug],
  },
  versions: {
    drafts: {
      autosave: true,
      schedulePublish: true,
    },
    maxPerDoc: 100,
  },
};
