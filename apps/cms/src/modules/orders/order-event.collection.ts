import type { CollectionConfig } from "payload";

import { orderEventEntity } from "@repo/schema/orders/order-event";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { nobody, ownerThroughOrPrivileged, serviceOrStaff } from "../../shared/lib/principal.access";

export const OrderEvents: CollectionConfig = {
  slug: "order-events",
  labels: { plural: "رویدادهای سفارش", singular: "رویداد سفارش", },
  access: {
    create: serviceOrStaff,
    delete: nobody,
    read: ownerThroughOrPrivileged("order.customer"),
    update: () => false,
  },
  admin: { hidden: true, },
  fields: payloadFields(orderEventEntity).all(),
};
