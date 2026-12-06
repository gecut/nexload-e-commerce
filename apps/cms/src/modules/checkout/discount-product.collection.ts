import type { CollectionConfig } from "payload";

import { discountProductEntity } from "@repo/schema/checkout/discount-product";

import { serviceOrStaff, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import {
  preventActiveDiscountTargetDelete,
  validateDiscountTargetChange,
} from "./discount-scope.hooks";

export const DiscountProducts: CollectionConfig = {
  slug: "discount-products",
  access: {
    create: staffOnly,
    delete: staffOnly,
    read: serviceOrStaff,
    update: staffOnly,
  },
  admin: { hidden: true, },
  labels: { plural: "محصول‌های تخفیف", singular: "محصول تخفیف", },
  fields: payloadFields(discountProductEntity).all(),
  hooks: {
    beforeChange: [validateDiscountTargetChange("products")],
    beforeDelete: [preventActiveDiscountTargetDelete("products")],
  },
  indexes: [{ fields: ["discount", "product"], unique: true, }],
};
