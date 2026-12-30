import type { CollectionConfig } from "payload";

import { productTagEntity } from "@repo/schema/catalog/product-tag";

import { productLinkTags, revalidator } from "@/modules/integration";
import { mergeSearchHooks, productRelationSearchHooks } from "@/modules/search";
import { publicRead, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const ProductTags: CollectionConfig = {
  slug: "product-tags",
  labels: { plural: "برچسب‌های محصول", singular: "برچسب محصول", },
  access: { create: staffOnly, delete: staffOnly, read: publicRead, update: staffOnly },
  admin: { description: "برچسب‌های این محصول.", hidden: true },
  hooks: mergeSearchHooks(revalidator.hooks("product-tags", {
    isPublic: () => true,
    tags: ({ doc, previousDoc, },) => productLinkTags(doc, previousDoc,),
  },), productRelationSearchHooks()),
  fields: payloadFields(productTagEntity).all(),
  indexes: [{ fields: ["product", "tag"], unique: true }],
};
