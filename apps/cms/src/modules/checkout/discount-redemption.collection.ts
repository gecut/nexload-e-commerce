import type { CollectionConfig } from "payload";

import { discountRedemptionEntity } from "@repo/schema/checkout/discount-redemption";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { serviceOrAdmin } from "../access";

export const DiscountRedemptions: CollectionConfig = {
  slug: "discount-redemptions",
  access: {
    create: serviceOrAdmin,
    delete: () => false,
    read: serviceOrAdmin,
    update: () => false,
  },
  admin: { hidden: true, },
  labels: { plural: "مصرف‌های تخفیف", singular: "مصرف تخفیف", },
  fields: payloadFields(discountRedemptionEntity).all(),
  indexes: [{ fields: ["discount", "order"], unique: true }],
};
