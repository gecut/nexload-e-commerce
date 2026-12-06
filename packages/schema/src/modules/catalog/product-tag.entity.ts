import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const productTagEntity = defineEntity({
  name: "ProductTag",
  fields: {
    product: field.relationship({
      payload: { index: true, },
      relationTo: "products",
      required: true,
    }),
    tag: field.relationship({
      payload: { index: true, },
      relationTo: "tags",
      required: true,
    }),
  },
});
