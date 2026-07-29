import { orderEventEntity } from "@repo/schema/orders/order-event";

import { ownerThroughOrPrivileged, serviceOrStaff } from "../access";

import type { CollectionConfig } from "payload";

export const OrderEvents: CollectionConfig = {
  slug: "order-events",
  labels: { plural: "رویدادهای سفارش", singular: "رویداد سفارش", },
  access: {
    create: serviceOrStaff,
    delete: () => false,
    read: ownerThroughOrPrivileged("order.customer"),
    update: () => false,
  },
  admin: { hidden: true, },
  fields: orderEventEntity.payload.all(),
};
