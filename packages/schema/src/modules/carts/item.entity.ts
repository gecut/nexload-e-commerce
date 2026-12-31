import * as z from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const cartItemEntity = defineEntity({
  name: "CartItem",
  fields: {
    cart: field.relationship({
      payload: { index: true, label: "سبد خرید", },
      relationTo: "carts",
      required: true,
    }),
    variant: field.relationship({
      payload: { index: true, label: "مدل محصول", },
      relationTo: "product-variants",
      required: true,
    }),
    quantity: field.number({ integer: true, minimum: 1, payload: { label: "تعداد", }, required: true, }),
  },
});

export const cartItemMutationSchema = cartItemEntity.schema(({ fields, }) => z.object({
  quantity: fields.quantity,
  variantId: productId(fields.variant),
}));

function productId (schema: typeof cartItemEntity.fields.variant.schema) {
  return schema;
}
