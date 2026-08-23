import { discountCategoryEntity } from "@repo/schema/checkout/discount-category";

import { serviceOrStaff, staffOnly } from "../access";
import {
  preventActiveDiscountTargetDelete,
  validateDiscountTargetChange,
} from "./discount-scope.hooks";

import type { CollectionConfig } from "payload";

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
  fields: discountCategoryEntity.payload.all(),
  hooks: {
    beforeChange: [validateDiscountTargetChange("categories")],
    beforeDelete: [preventActiveDiscountTargetDelete("categories")],
  },
  indexes: [{ fields: ["discount", "category"], unique: true, }],
};
