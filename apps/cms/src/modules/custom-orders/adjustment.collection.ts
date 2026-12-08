import type { CollectionConfig } from "payload";

import { customOrderAdjustmentEntity } from "@repo/schema/custom-orders/custom-order-adjustment";

import { adminOnly, hiddenUnlessAdmin, nobody, ownerThroughOrPrivileged } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const CustomOrderAdjustments: CollectionConfig = {
  slug: "custom-order-adjustments",
  labels: { plural: "تعدیل‌های سفارش اختصاصی", singular: "تعدیل سفارش اختصاصی" },
  access: {
    create: adminOnly,
    delete: nobody,
    read: ownerThroughOrPrivileged("customOrder.customer"),
    update: nobody,
  },
  admin: {
    group: "سفارش اختصاصی",
    hidden: hiddenUnlessAdmin,
  },
  fields: payloadFields(customOrderAdjustmentEntity).all(),
};
