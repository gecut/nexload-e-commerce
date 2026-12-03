import type { CollectionConfig } from "payload";

import { productTagEntity } from "@repo/schema/catalog/product-tag";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { publicRead, staffOnly } from "../access";

export const ProductTags: CollectionConfig = {
  slug: "product-tags",
  labels: { plural: "برچسب‌های محصول", singular: "برچسب محصول", },
  access: { create: staffOnly, delete: staffOnly, read: publicRead, update: staffOnly },
  admin: { hidden: true },
  fields: payloadFields(productTagEntity).all(),
  indexes: [{ fields: ["product", "tag"], unique: true }],
};
