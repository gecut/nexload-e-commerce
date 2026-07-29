import { paymentAttemptEntity } from "@repo/schema/payments/payment-attempt";

import { ownerThroughOrPrivileged, serviceOrAdmin } from "../access";

import type { CollectionConfig } from "payload";

export const PaymentAttempts: CollectionConfig = {
  slug: "payment-attempts",
  labels: { plural: "تلاش‌های پرداخت", singular: "تلاش پرداخت", },
  access: {
    create: serviceOrAdmin,
    delete: () => false,
    read: ownerThroughOrPrivileged("payment.order.customer"),
    update: serviceOrAdmin,
  },
  admin: { hidden: true, },
  fields: paymentAttemptEntity.payload.all(),
  indexes: [{ fields: ["payment", "idempotencyKey"], unique: true }],
};
