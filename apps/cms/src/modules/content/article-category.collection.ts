import { articleCategoryEntity } from "@repo/schema/content/article-category";

import { publishedOrStaff, staffOnly } from "../access";

import type { CollectionConfig } from "payload";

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
  fields: articleCategoryEntity.payload.all(),
};
