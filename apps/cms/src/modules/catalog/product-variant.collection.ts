import { productVariantEntity } from "@repo/schema/catalog/product-variant";

import { publishedOrStaff, staffOnly } from "../access";
import { validateActiveVariantPricing } from "./pricing-tier.hooks";

import type { CollectionConfig } from "payload";

export const ProductVariants: CollectionConfig = {
  slug: "product-variants",
  labels: { plural: "تنوع‌های محصول", singular: "تنوع محصول", },
  defaultSort: "sku",
  access: {
    create: staffOnly,
    delete: staffOnly,
    read: publishedOrStaff("active", true),
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["sku", "product", "price", "stockQuantity", "active"],
    group: "فروشگاه",
    listSearchableFields: ["sku", "title"],
    useAsTitle: "sku",
  },
  fields: productVariantEntity.payload.all(),
  hooks: { beforeChange: [validateActiveVariantPricing], },
};
