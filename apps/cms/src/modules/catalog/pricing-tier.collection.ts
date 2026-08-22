import { pricingTierEntity } from "@repo/schema/catalog/pricing-tier";

import { publishedOrStaff, staffOnly } from "../access";
import { validatePricingTierChange } from "./pricing-tier.hooks";

import type { CollectionConfig } from "payload";

export const PricingTiers: CollectionConfig = {
  slug: "pricing-tiers",
  labels: { plural: "سطح‌های قیمت", singular: "سطح قیمت", },
  defaultSort: "minimumQuantity",
  access: {
    create: staffOnly,
    delete: () => false,
    read: publishedOrStaff("active", true),
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["product", "minimumQuantity", "maximumQuantity", "active"],
    description: "تعریف بازه‌های تعدادی قیمت برای هر محصول",
    group: "فروشگاه",
    useAsTitle: "minimumQuantity",
  },
  fields: pricingTierEntity.payload.all(),
  hooks: { beforeChange: [validatePricingTierChange], },
  indexes: [{ fields: ["product", "minimumQuantity"], unique: true, }],
};
