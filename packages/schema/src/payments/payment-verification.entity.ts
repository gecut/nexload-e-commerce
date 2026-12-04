import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { ltrTextField } from "../fields/semantic-fields";

export const paymentVerificationEntity = defineEntity({
  name: "PaymentVerification",
  fields: {
    attempt: field.relationship({
      payload: { index: true, },
      relationTo: "payment-attempts",
      required: true,
    }),
    provider: ltrTextField({ index: true, label: "درگاه", required: true, }),
    providerReference: ltrTextField({
      index: true,
      label: "مرجع درگاه",
      required: true,
    }),
    outcome: field.select({
      values: [
        "succeeded",
        "failed"
      ] as const,
    }),
    receivedAt: field.date({
      payload: { index: true, label: "زمان دریافت", },
      required: true,
    }),
    providerData: field.native({
      payload: { type: "json", },
      schema: z.record(
        z.string(), z.unknown()
      ),
    }),
  },
});
