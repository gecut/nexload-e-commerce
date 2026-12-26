import type { CollectionConfig } from "payload";

import { articleCategoryEntity } from "@repo/schema/content/article-category";

import { articleCategoryTags, revalidator } from "@/modules/integration";
import { publishedOrStaff, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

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
    description: "دسته‌بندی مقاله‌ها. اگر یکی غیرفعال شود، مقاله‌های آن در سایت دیده نمی‌شوند.",
    useAsTitle: "title",
  },
  fields: payloadFields(articleCategoryEntity).all(),
  hooks: revalidator.hooks("article-categories", {
    isPublic: () => true,
    tags: articleCategoryTags,
  },),
};
