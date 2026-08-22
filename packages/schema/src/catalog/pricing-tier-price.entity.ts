import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney } from "../semantic-fields";

export const pricingTierPriceEntity = defineEntity({
  name: "PricingTierPrice",
  fields: {
    pricingTier: field.relationship({
      payload: { index: true, },
      relationTo: "pricing-tiers",
      required: true,
    }),
    variant: field.relationship({
      payload: { index: true, },
      relationTo: "product-variants",
      required: true,
    }),
    unitPrice: canonicalMoney("unitPrice"),
  },
});
