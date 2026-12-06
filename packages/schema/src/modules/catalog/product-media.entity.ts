import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const productMediaEntity = defineEntity({
  name: "ProductMedia",
  fields: {
    product: field.relationship({
      payload: { index: true, },
      relationTo: "products",
      required: true,
    }),
    media: field.relationship({
      payload: { index: true, },
      relationTo: "media",
      required: true,
    }),
    sortOrder: field.number({ defaultValue: 0, integer: true, }),
    isPrimary: field.boolean({
      defaultValue: false,
      payload: { index: true, label: "تصویر اصلی", },
    }),
  },
});
