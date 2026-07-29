import { paymentEntity } from "@repo/schema/payments/payment";

import { ownerThroughOrPrivileged, serviceOrAdmin } from "../access";

import type { CollectionConfig } from "payload";

export const Payments: CollectionConfig = {
  slug: "payments",
  labels: { plural: "پرداخت‌ها", singular: "پرداخت", },
  access: {
    create: serviceOrAdmin,
    delete: () => false,
    read: ownerThroughOrPrivileged("order.customer"),
    update: serviceOrAdmin,
  },
  admin: { hidden: true, },
  fields: paymentEntity.payload.all(),
};
