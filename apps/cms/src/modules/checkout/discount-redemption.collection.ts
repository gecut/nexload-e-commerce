import { discountRedemptionEntity } from "@repo/schema/checkout/discount-redemption";

import { serviceOrAdmin } from "../access";

import type { CollectionConfig } from "payload";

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
  fields: discountRedemptionEntity.payload.all(),
  indexes: [{ fields: ["discount", "order"], unique: true }],
};
