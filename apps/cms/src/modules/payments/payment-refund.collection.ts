import type { CollectionConfig } from "payload";

import { paymentRefundEntity } from "@repo/schema/payments/payment-refund";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { adminOnly } from "../access";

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
  fields: payloadFields(paymentRefundEntity).all(),
};
