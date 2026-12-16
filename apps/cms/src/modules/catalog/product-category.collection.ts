import type { CollectionConfig } from "payload";

import { productCategoryEntity } from "@repo/schema/catalog/product-category";

import { productRelationTags, revalidator } from "@/modules/integration";
import { mergeSearchHooks, productRelationSearchHooks } from "@/modules/search";
import { publicRead, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const ProductCategories: CollectionConfig = {
  slug: "product-categories",
  labels: { plural: "اتصال محصول و دسته", singular: "اتصال محصول و دسته", },
  access: { create: staffOnly, delete: staffOnly, read: publicRead, update: staffOnly },
  admin: { hidden: true },
  hooks: mergeSearchHooks(revalidator.hooks("product-categories", {
    isPublic: () => true,
    tags: ({ doc, },) => productRelationTags(doc,),
  },), productRelationSearchHooks()),
  fields: payloadFields(productCategoryEntity).all(),
  indexes: [{ fields: ["product", "category"], unique: true }],
};
