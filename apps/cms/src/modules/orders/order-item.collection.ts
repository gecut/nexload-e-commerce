import { orderItemEntity } from "@repo/schema/orders/order-item";

import { ownerThroughOrPrivileged, serviceOrAdmin } from "../access";

import type { CollectionConfig } from "payload";

export const OrderItems: CollectionConfig = {
  slug: "order-items",
  labels: { plural: "اقلام سفارش", singular: "قلم سفارش", },
  access: {
    create: serviceOrAdmin,
    delete: () => false,
    read: ownerThroughOrPrivileged("order.customer"),
    update: () => false,
  },
  admin: { hidden: true, },
  fields: orderItemEntity.payload.all(),
};
