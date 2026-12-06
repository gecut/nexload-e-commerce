import type { CollectionConfig } from "payload";

import { productCategoryEntity } from "@repo/schema/catalog/product-category";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { publicRead, staffOnly } from "../../shared/lib/principal.access";
import { productRelationTags } from "../integration/revalidation-rules";
import { revalidator } from "../integration/revalidator";

export const ProductCategories: CollectionConfig = {
  slug: "product-categories",
  labels: { plural: "اتصال محصول و دسته", singular: "اتصال محصول و دسته", },
  access: { create: staffOnly, delete: staffOnly, read: publicRead, update: staffOnly },
  admin: { hidden: true },
  hooks: revalidator.hooks("product-categories", {
    isPublic: () => true,
    tags: ({ doc, },) => productRelationTags(doc,),
  },),
  fields: payloadFields(productCategoryEntity).all(),
  indexes: [{ fields: ["product", "category"], unique: true }],
};
