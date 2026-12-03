import type { CollectionConfig } from "payload";

import { productCategoryEntity } from "@repo/schema/catalog/product-category";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { publicRead, staffOnly } from "../access";

export const ProductCategories: CollectionConfig = {
  slug: "product-categories",
  labels: { plural: "اتصال محصول و دسته", singular: "اتصال محصول و دسته", },
  access: { create: staffOnly, delete: staffOnly, read: publicRead, update: staffOnly },
  admin: { hidden: true },
  fields: payloadFields(productCategoryEntity).all(),
  indexes: [{ fields: ["product", "category"], unique: true }],
};
