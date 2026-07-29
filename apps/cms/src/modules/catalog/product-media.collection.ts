import { productMediaEntity } from "@repo/schema/catalog/product-media";

import { publicRead, staffOnly } from "../access";

import type { CollectionConfig } from "payload";

export const ProductMedia: CollectionConfig = {
  slug: "product-media",
  labels: { plural: "رسانه‌های محصول", singular: "رسانه محصول", },
  access: { create: staffOnly, delete: staffOnly, read: publicRead, update: staffOnly },
  admin: { hidden: true },
  fields: productMediaEntity.payload.all(),
  indexes: [{ fields: ["product", "media"], unique: true }],
};
