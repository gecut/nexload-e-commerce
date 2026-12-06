import type { Access, CollectionConfig, Where } from "payload";

import { articleEntity } from "@repo/schema/content/article";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { isService, isStaff, staffOnly } from "../../shared/lib/principal.access";
import { configureRichTextEditor } from "../../shared/lib/rich-text-editor.util";
import { storefrontPreview } from "../../shared/lib/storefront-preview.util";
import { articleTags } from "../integration/revalidation-rules";
import { revalidator } from "../integration/revalidator";
import { articlePublicationHooks } from "./article-publication.hooks";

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
    defaultColumns: ["title", "category", "_status", "publishedAt", "updatedAt"],
    group: "محتوا",
    listSearchableFields: ["title", "slug", "excerpt"],
    preview: storefrontPreview("/blogs"),
    useAsTitle: "title",
  },
  fields: configureRichTextEditor(
    articleFields,
    "content",
    "article",
  ),
  hooks: {
    ...articlePublicationHooks,
    ...revalidator.hooks("articles", {
      tags: ({ doc, previousDoc, },) => articleTags(doc, previousDoc,),
    },),
  },
  versions: {
    drafts: {
      autosave: true,
      schedulePublish: true,
    },
    maxPerDoc: 100,
  },
};
