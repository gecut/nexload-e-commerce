import type { CollectionConfig } from "payload";

import { discountCategoryEntity } from "@repo/schema/checkout/discount-category";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { serviceOrStaff, staffOnly } from "../../shared/lib/principal.access";
import {
  preventActiveDiscountTargetDelete,
  validateDiscountTargetChange,
} from "./discount-scope.hooks";

export const DiscountCategories: CollectionConfig = {
  slug: "discount-categories",
  access: {
    create: staffOnly,
    delete: staffOnly,
    read: serviceOrStaff,
    update: staffOnly,
  },
  admin: { hidden: true, },
  labels: { plural: "دسته‌های تخفیف", singular: "دسته تخفیف", },
  fields: payloadFields(discountCategoryEntity).all(),
  hooks: {
    beforeChange: [validateDiscountTargetChange("categories")],
    beforeDelete: [preventActiveDiscountTargetDelete("categories")],
  },
  indexes: [{ fields: ["discount", "category"], unique: true, }],
};
