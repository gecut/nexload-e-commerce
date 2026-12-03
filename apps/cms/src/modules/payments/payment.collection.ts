import type { CollectionConfig } from "payload";

import { paymentEntity } from "@repo/schema/payments/payment";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { ownerThroughOrPrivileged, serviceOrAdmin } from "../access";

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
  fields: payloadFields(paymentEntity).all(),
};
