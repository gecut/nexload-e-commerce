import type { CollectionConfig } from "payload";

import { paymentAttemptEntity } from "@repo/schema/payments/payment-attempt";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { nobody, ownerThroughOrPrivileged, serviceOrAdmin } from "../../shared/lib/principal.access";

export const PaymentAttempts: CollectionConfig = {
  slug: "payment-attempts",
  labels: { plural: "تلاش‌های پرداخت", singular: "تلاش پرداخت", },
  access: {
    create: serviceOrAdmin,
    delete: nobody,
    read: ownerThroughOrPrivileged("payment.order.customer"),
    update: serviceOrAdmin,
  },
  admin: { hidden: true, },
  fields: payloadFields(paymentAttemptEntity).all(),
  indexes: [{ fields: ["payment", "idempotencyKey"], unique: true }],
};
