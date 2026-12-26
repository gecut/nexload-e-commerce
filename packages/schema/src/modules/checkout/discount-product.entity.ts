import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const discountProductEntity = defineEntity({
  name: "DiscountProduct",
  fields: {
    discount: field.relationship({
      payload: { index: true, label: "کد تخفیف", },
      relationTo: "discounts",
      required: true,
    }),
    product: field.relationship({
      payload: { index: true, label: "محصول", },
      relationTo: "products",
      required: true,
    }),
  },
});
