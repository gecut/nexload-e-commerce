import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const discountCategoryEntity = defineEntity({
  name: "DiscountCategory",
  fields: {
    discount: field.relationship({
      payload: { index: true, label: "کد تخفیف", },
      relationTo: "discounts",
      required: true,
    }),
    category: field.relationship({
      payload: { index: true, label: "دسته‌بندی", },
      relationTo: "categories",
      required: true,
    }),
  },
});
