import type { CollectionConfig } from "payload";

import { productTagEntity } from "@repo/schema/catalog/product-tag";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { publicRead, staffOnly } from "../../shared/lib/principal.access";
import { productRelationTags } from "../integration/revalidation-rules";
import { revalidator } from "../integration/revalidator";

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
