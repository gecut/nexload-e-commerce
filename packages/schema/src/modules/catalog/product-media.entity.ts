import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const productMediaEntity = defineEntity({
  name: "ProductMedia",
  fields: {
    product: field.relationship({
      payload: { index: true, label: "محصول", },
      relationTo: "products",
      required: true,
    }),
    media: field.relationship({
      payload: { index: true, label: "تصویر", },
      relationTo: "media",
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
    isPrimary: field.boolean({
      defaultValue: false,
      payload: {
        admin: { description: "این تصویر در فهرست محصولات دیده می‌شود.", },
        index: true,
        label: "تصویر اصلی",
      },
    }),
  },
});
