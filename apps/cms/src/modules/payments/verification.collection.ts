import type { CollectionConfig } from "payload";

import { paymentVerificationEntity } from "@repo/schema/payments/payment-verification";

import { nobody, serviceOrAdmin } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const PaymentVerifications: CollectionConfig = {
  slug: "legacy-payment-verifications",
  labels: { plural: "نتایج راستی‌آزمایی پرداخت", singular: "نتیجه راستی‌آزمایی پرداخت", },
  access: {
    create: serviceOrAdmin, // drain only, see plan Task 19
    delete: nobody,
    read: serviceOrAdmin,
    update: () => false,
  },
  admin: { hidden: true, },
  fields: payloadFields(paymentVerificationEntity).all(),
  indexes: [{ fields: ["provider", "providerReference"], unique: true }],
};
