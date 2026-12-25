import type { CollectionConfig } from "payload";

import { discountCategoryEntity } from "@repo/schema/checkout/discount-category";

import { serviceOrStaff, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { preventActiveDiscountTargetDelete } from "./_discount-target-delete.service";
import { validateDiscountTargetChange } from "./_discount-target.before-change";

export const DiscountCategories: CollectionConfig = {
  slug: "discount-categories",
  access: {
    create: staffOnly,
    delete: staffOnly,
    read: serviceOrStaff,
    update: staffOnly,
  },
  admin: { description: "دسته‌بندی‌هایی که این کد تخفیف روی آن‌ها کار می‌کند.", hidden: true, },
  labels: { plural: "دسته‌بندی‌های مشمول تخفیف", singular: "دسته‌بندی مشمول تخفیف", },
  fields: payloadFields(discountCategoryEntity).all(),
  hooks: {
    beforeChange: [validateDiscountTargetChange("categories")],
    beforeDelete: [preventActiveDiscountTargetDelete("categories")],
  },
  indexes: [{ fields: ["discount", "category"], unique: true, }],
};
