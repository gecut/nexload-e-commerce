import type { CollectionConfig } from "payload";

import { paymentEntity } from "@repo/schema/payments/payment";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { nobody, ownerThroughOrPrivileged, serviceOrAdmin } from "../../shared/lib/principal.access";

export const Payments: CollectionConfig = {
  slug: "payments",
  labels: { plural: "پرداخت‌ها", singular: "پرداخت", },
  access: {
    create: serviceOrAdmin,
    delete: nobody,
    read: ownerThroughOrPrivileged("order.customer"),
    update: serviceOrAdmin,
  },
  admin: { hidden: true, },
  fields: payloadFields(paymentEntity).all(),
};
