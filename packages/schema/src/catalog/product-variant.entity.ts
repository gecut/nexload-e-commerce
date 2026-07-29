import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney } from "../semantic-fields";

export const variantOptionFields = {
  label: field.text({ required: true, trim: true, }),
  value: field.text({ required: true, trim: true, }),
} as const;

export const productVariantEntity = defineEntity({
  name: "ProductVariant",
  fields: {
    product: field.relationship({
      payload: { index: true, },
      relationTo: "products",
      required: true,
    }),
    sku: field.text({ payload: { index: true, unique: true, }, required: true, trim: true, }),
    title: field.text({ required: true, trim: true, }),
    price: canonicalMoney("price"),
    compareAtPrice: canonicalMoney(
      "compareAtPrice", { nullable: true, }
    ),
    stockQuantity: field.number({
      defaultValue: 0,
      integer: true,
      minimum: 0,
      payload: { index: true, },
      safe: true,
    }),
    active: field.boolean({ defaultValue: true, payload: { index: true, }, }),
    options: field.array({ fields: variantOptionFields, maxRows: 12, }),
  },
});

export const productVariantMutationSchema = productVariantEntity.schema(({ pick, }) => pick(
  [
    "product",
    "sku",
    "title",
    "price",
    "compareAtPrice",
    "stockQuantity",
    "active",
    "options"
  ], {
    optional: [
      "active",
      "compareAtPrice",
      "options",
      "stockQuantity"
    ],
  }
));
