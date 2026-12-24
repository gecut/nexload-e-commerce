import type { CollectionConfig } from "payload";

import { customOrderAdjustmentEntity } from "@repo/schema/custom-orders/custom-order-adjustment";

import { adminOnly, hiddenUnlessAdmin, nobody, ownerThroughOrPrivileged } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const CustomOrderAdjustments: CollectionConfig = {
  slug: "custom-order-adjustments",
  labels: { plural: "تغییرهای مبلغ سفارش اختصاصی", singular: "تغییر مبلغ" },
  access: {
    create: adminOnly,
    delete: nobody,
    read: ownerThroughOrPrivileged("customOrder.customer"),
    update: nobody,
  },
  admin: {
    description:
      "مبلغ‌هایی که به سفارش اختصاصی اضافه یا از آن کم شده است. مورد تازه را داخل همان سفارش ثبت کنید.",
    hidden: hiddenUnlessAdmin,
  },
  fields: payloadFields(customOrderAdjustmentEntity).all(),
};
