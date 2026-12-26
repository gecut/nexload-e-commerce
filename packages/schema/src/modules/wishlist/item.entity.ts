import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const wishlistItemEntity = defineEntity({
  name: "WishlistItem",
  fields: {
    customer: field.relationship({
      payload: { index: true, label: "مشتری", },
      relationTo: "customers",
      required: true,
    }),
    product: field.relationship({
      payload: { index: true, label: "محصول", },
      relationTo: "products",
      required: true,
    }),
  },
});

export const wishlistToggleSchema = wishlistItemEntity.schema(({ pick, }) => pick([
  "customer",
  "product"
]));
