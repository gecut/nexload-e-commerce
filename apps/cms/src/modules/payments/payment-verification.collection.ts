import type { CollectionConfig } from "payload";

import { paymentVerificationEntity } from "@repo/schema/payments/payment-verification";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { nobody, serviceOrAdmin } from "../../shared/lib/principal.access";

export const PaymentVerifications: CollectionConfig = {
  slug: "payment-verifications",
  labels: { plural: "نتایج راستی‌آزمایی پرداخت", singular: "نتیجه راستی‌آزمایی پرداخت", },
  access: {
    create: serviceOrAdmin,
    delete: nobody,
    read: serviceOrAdmin,
    update: () => false,
  },
  admin: { hidden: true, },
  fields: payloadFields(paymentVerificationEntity).all(),
  indexes: [{ fields: ["provider", "providerReference"], unique: true }],
};
