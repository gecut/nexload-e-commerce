import type { CollectionConfig } from "payload";

import { orderEventEntity } from "@repo/schema/orders/order-event";

import { nobody, ownerThroughOrPrivileged, serviceOrStaff } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const OrderEvents: CollectionConfig = {
  slug: "order-events",
  labels: { plural: "تاریخچه سفارش", singular: "مرحله سفارش", },
  access: {
    create: serviceOrStaff,
    delete: nobody,
    read: ownerThroughOrPrivileged("order.customer"),
    update: () => false,
  },
  admin: {
    description: "هر کاری که روی این سفارش انجام شده، با زمان و نام انجام‌دهنده.",
    hidden: true,
  },
  fields: payloadFields(orderEventEntity).all(),
};
