import type { CollectionConfig } from "payload";

import { discountProductEntity } from "@repo/schema/checkout/discount-product";

import { serviceOrStaff, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { preventActiveDiscountTargetDelete } from "./_discount-target-delete.service";
import { validateDiscountTargetChange } from "./_discount-target.before-change";

export const DiscountProducts: CollectionConfig = {
  slug: "discount-products",
  access: {
    create: staffOnly,
    delete: staffOnly,
    read: serviceOrStaff,
    update: staffOnly,
  },
  admin: { description: "محصولاتی که این کد تخفیف روی آن‌ها کار می‌کند.", hidden: true, },
  labels: { plural: "محصولات مشمول تخفیف", singular: "محصول مشمول تخفیف", },
  fields: payloadFields(discountProductEntity).all(),
  hooks: {
    beforeChange: [validateDiscountTargetChange("products")],
    beforeDelete: [preventActiveDiscountTargetDelete("products")],
  },
  indexes: [{ fields: ["discount", "product"], unique: true, }],
};
