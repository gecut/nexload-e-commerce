import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const productCategoryEntity = defineEntity({
  name: "ProductCategory",
  fields: {
    product: field.relationship({
      payload: { index: true, label: "محصول", },
      relationTo: "products",
      required: true,
    }),
    category: field.relationship({
      payload: { index: true, label: "دسته‌بندی", },
      relationTo: "categories",
      required: true,
    }),
    sortOrder: field.number({
      defaultValue: 0,
      integer: true,
      payload: {
        admin: { description: "عدد کوچک‌تر، زودتر دیده می‌شود.", },
        label: "ترتیب نمایش",
      },
    }),
  },
});
