import type { CollectionConfig } from "payload";

import { orderItemEntity } from "@repo/schema/orders/order-item";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { nobody, ownerThroughOrPrivileged, serviceOrAdmin } from "../../shared/lib/principal.access";

export const OrderItems: CollectionConfig = {
  slug: "order-items",
  labels: { plural: "اقلام سفارش", singular: "قلم سفارش", },
  access: {
    create: serviceOrAdmin,
    delete: nobody,
    read: ownerThroughOrPrivileged("order.customer"),
    update: () => false,
  },
  admin: { hidden: true, },
  fields: payloadFields(orderItemEntity).all(),
};
