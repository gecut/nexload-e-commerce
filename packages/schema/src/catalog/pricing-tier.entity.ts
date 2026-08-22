import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const pricingTierEntity = defineEntity({
  name: "PricingTier",
  fields: {
    product: field.relationship({
      payload: { index: true, },
      relationTo: "products",
      required: true,
    }),
    minimumQuantity: field.number({
      integer: true,
      minimum: 1,
      payload: { index: true, },
      required: true,
      safe: true,
    }),
    maximumQuantity: field.number({
      integer: true,
      minimum: 1,
      nullable: true,
      safe: true,
    }),
    active: field.boolean({ defaultValue: false, payload: { index: true, }, }),
  },
});
