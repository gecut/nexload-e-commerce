import { paymentRefundEntity } from "@repo/schema/payments/payment-refund";

import { adminOnly } from "../access";

import type { CollectionConfig } from "payload";

export const PaymentRefunds: CollectionConfig = {
  slug: "payment-refunds",
  labels: { plural: "بازپرداخت‌ها", singular: "بازپرداخت", },
  access: {
    create: adminOnly,
    delete: () => false,
    read: adminOnly,
    update: () => false,
  },
  admin: { hidden: true, },
  fields: paymentRefundEntity.payload.all(),
};
