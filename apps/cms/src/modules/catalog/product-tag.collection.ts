import { productTagEntity } from "@repo/schema/catalog/product-tag";

import { publicRead, staffOnly } from "../access";

import type { CollectionConfig } from "payload";

export const ProductTags: CollectionConfig = {
  slug: "product-tags",
  labels: { plural: "برچسب‌های محصول", singular: "برچسب محصول", },
  access: { create: staffOnly, delete: staffOnly, read: publicRead, update: staffOnly },
  admin: { hidden: true },
  fields: productTagEntity.payload.all(),
  indexes: [{ fields: ["product", "tag"], unique: true }],
};
