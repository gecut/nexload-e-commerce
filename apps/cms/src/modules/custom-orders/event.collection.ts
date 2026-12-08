import type { CollectionConfig } from "payload";

import { customOrderEventEntity } from "@repo/schema/custom-orders/custom-order-event";

import { nobody, ownerThroughOrPrivileged } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const CustomOrderEvents: CollectionConfig = {
  slug: "custom-order-events",
  labels: { plural: "رویدادهای سفارش اختصاصی", singular: "رویداد سفارش اختصاصی" },
  access: {
    create: nobody,
    delete: nobody,
    read: ownerThroughOrPrivileged("customOrder.customer"),
    update: nobody,
  },
  admin: {
    hidden: true,
  },
  fields: payloadFields(customOrderEventEntity).all(),
};
