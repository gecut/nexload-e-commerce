import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const cartItemEntity = defineEntity({
  name: "CartItem",
  fields: {
    cart: field.relationship({
      payload: { index: true, },
      relationTo: "carts",
      required: true,
    }),
    variant: field.relationship({
      payload: { index: true, },
      relationTo: "product-variants",
      required: true,
    }),
    quantity: field.number({ integer: true, maximum: 100, minimum: 1, required: true, }),
  },
});

export const cartItemMutationSchema = cartItemEntity.schema(({ fields, z, }) => z.object({
  quantity: fields.quantity,
  variantId: productId(fields.variant),
}));

function productId (schema: typeof cartItemEntity.fields.variant.schema) {
  return schema;
}
