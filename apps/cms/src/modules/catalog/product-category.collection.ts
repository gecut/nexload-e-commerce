import { productCategoryEntity } from "@repo/schema/catalog/product-category";

import { publicRead, staffOnly } from "../access";

import type { CollectionConfig } from "payload";

export const ProductCategories: CollectionConfig = {
  slug: "product-categories",
  labels: { plural: "اتصال محصول و دسته", singular: "اتصال محصول و دسته", },
  access: { create: staffOnly, delete: staffOnly, read: publicRead, update: staffOnly },
  admin: { hidden: true },
  fields: productCategoryEntity.payload.all(),
  indexes: [{ fields: ["product", "category"], unique: true }],
};
