import type { CollectionConfig } from "payload";

import { orderItemEntity } from "@repo/schema/orders/order-item";

import { nobody, ownerThroughOrPrivileged, serviceOrAdmin } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const OrderItems: CollectionConfig = {
  slug: "order-items",
  labels: { plural: "کالاهای سفارش", singular: "کالای سفارش", },
  access: {
    create: serviceOrAdmin,
    delete: nobody,
    read: ownerThroughOrPrivileged("order.customer"),
    update: () => false,
  },
  admin: { description: "کالاهای این سفارش با قیمت زمان خرید.", hidden: true, },
  fields: payloadFields(orderItemEntity).all(),
};
