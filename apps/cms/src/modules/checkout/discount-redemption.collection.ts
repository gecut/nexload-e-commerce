import type { CollectionConfig } from "payload";

import { discountRedemptionEntity } from "@repo/schema/checkout/discount-redemption";

import { nobody, serviceOrAdmin } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const DiscountRedemptions: CollectionConfig = {
  slug: "discount-redemptions",
  access: {
    create: serviceOrAdmin,
    delete: nobody,
    read: serviceOrAdmin,
    update: () => false,
  },
  admin: { description: "هر بار که مشتری از یک کد تخفیف استفاده کرده است.", hidden: true, },
  labels: { plural: "استفاده از کد تخفیف", singular: "استفاده از کد تخفیف", },
  fields: payloadFields(discountRedemptionEntity).all(),
  indexes: [{ fields: ["discount", "order"], unique: true }],
};
