import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney } from "../fields/semantic-fields";

export const variantPricingTierFields = {
  minimumQuantity: field.number({
    integer: true,
    minimum: 1,
    required: true,
    safe: true,
  }),
  discountBasisPoints: field.number({
    integer: true,
    maximum: 10_000,
    minimum: 1,
    payload: {
      label: "درصد تخفیف",
      admin: { components: { Field: { path: "@/components/payload/percentage-discount-field#PercentageDiscountField", }, }, },
    },
    required: true,
    safe: true,
  }),
} as const;

export const productVariantEntity = defineEntity({
  name: "ProductVariant",
  fields: {
    product: field.relationship({
      payload: { index: true, },
      relationTo: "products",
      required: true,
    }),
    sku: field.text({
      payload: { index: true, unique: true, },
      required: true,
      trim: true,
    }),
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
    pricingTiers: field.array({
      fields: variantPricingTierFields,
      payload: { label: "سطح‌های قیمت تعدادی", },
    }),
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
    "pricingTiers"
  ], {
    optional: [
      "active",
      "compareAtPrice",
      "stockQuantity",
      "pricingTiers"
    ],
  }
));
