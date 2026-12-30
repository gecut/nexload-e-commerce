import type { CollectionConfig } from "payload";

import { productCategoryEntity } from "@repo/schema/catalog/product-category";

import { productLinkTags, revalidator } from "@/modules/integration";
import { mergeSearchHooks, productRelationSearchHooks } from "@/modules/search";
import { publicRead, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const ProductCategories: CollectionConfig = {
  slug: "product-categories",
  labels: { plural: "دسته‌بندی‌های محصول", singular: "دسته‌بندی محصول", },
  access: { create: staffOnly, delete: staffOnly, read: publicRead, update: staffOnly },
  admin: { description: "دسته‌بندی‌هایی که این محصول در آن‌ها دیده می‌شود.", hidden: true },
  hooks: mergeSearchHooks(revalidator.hooks("product-categories", {
    isPublic: () => true,
    tags: ({ doc, previousDoc, },) => productLinkTags(doc, previousDoc,),
  },), productRelationSearchHooks()),
  fields: payloadFields(productCategoryEntity).all(),
  indexes: [{ fields: ["product", "category"], unique: true }],
};
