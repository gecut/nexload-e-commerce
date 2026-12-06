import type { CollectionConfig } from "payload";

import { productTagEntity } from "@repo/schema/catalog/product-tag";

import { productRelationTags, revalidator } from "@/modules/integration";
import { publicRead, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const ProductTags: CollectionConfig = {
  slug: "product-tags",
  labels: { plural: "برچسب‌های محصول", singular: "برچسب محصول", },
  access: { create: staffOnly, delete: staffOnly, read: publicRead, update: staffOnly },
  admin: { hidden: true },
  hooks: revalidator.hooks("product-tags", {
    isPublic: () => true,
    tags: ({ doc, },) => productRelationTags(doc,),
  },),
  fields: payloadFields(productTagEntity).all(),
  indexes: [{ fields: ["product", "tag"], unique: true }],
};
