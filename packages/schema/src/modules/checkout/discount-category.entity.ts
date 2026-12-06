import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const discountCategoryEntity = defineEntity({
  name: "DiscountCategory",
  fields: {
    discount: field.relationship({
      payload: { index: true, },
      relationTo: "discounts",
      required: true,
    }),
    category: field.relationship({
      payload: { index: true, },
      relationTo: "categories",
      required: true,
    }),
  },
});
