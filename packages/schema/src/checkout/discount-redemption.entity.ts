import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney } from "../fields/semantic-fields";

export const discountRedemptionEntity = defineEntity({
  name: "DiscountRedemption",
  fields: {
    discount: field.relationship({
      payload: { index: true, },
      relationTo: "discounts",
      required: true,
    }),
    customer: field.relationship({
      payload: { index: true, },
      relationTo: "customers",
      required: true,
    }),
    order: field.relationship({
      payload: { index: true, },
      relationTo: "orders",
      required: true,
    }),
    amount: canonicalMoney("amount"),
  },
});
