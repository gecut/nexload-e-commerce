import type { CollectionConfig } from "payload";

import { articleCategoryEntity } from "@repo/schema/content/article-category";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { publishedOrStaff, staffOnly } from "../access";

export const ArticleCategories: CollectionConfig = {
  slug: "article-categories",
  labels: { plural: "دسته‌بندی‌های مقاله", singular: "دسته‌بندی مقاله", },
  defaultSort: "title",
  access: {
    create: staffOnly,
    delete: staffOnly,
    read: publishedOrStaff("active", true, "content:read"),
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["title", "active", "slug", "updatedAt"],
    group: "محتوا",
    listSearchableFields: ["title", "slug"],
    useAsTitle: "title",
  },
  fields: payloadFields(articleCategoryEntity).all(),
};
