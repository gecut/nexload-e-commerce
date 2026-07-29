import { paymentVerificationEntity } from "@repo/schema/payments/payment-verification";

import { serviceOrAdmin } from "../access";

import type { CollectionConfig } from "payload";

export const PaymentVerifications: CollectionConfig = {
  slug: "payment-verifications",
  labels: { plural: "نتایج راستی‌آزمایی پرداخت", singular: "نتیجه راستی‌آزمایی پرداخت", },
  access: {
    create: serviceOrAdmin,
    delete: () => false,
    read: serviceOrAdmin,
    update: () => false,
  },
  admin: { hidden: true, },
  fields: paymentVerificationEntity.payload.all(),
  indexes: [{ fields: ["provider", "providerReference"], unique: true }],
};
