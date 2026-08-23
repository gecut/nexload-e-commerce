import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { variantOptionFields } from "../catalog/product-variant.entity";
import { canonicalMoney, ltrTextField } from "../semantic-fields";

export const productSnapshotFields = {
  productId: ltrTextField({ label: "شناسه محصول", required: true, }),
  variantId: ltrTextField({ label: "شناسه تنوع", required: true, }),
  options: field.array({ fields: variantOptionFields, }),
  sku: ltrTextField({ label: "SKU", required: true, }),
  slug: ltrTextField({ label: "Slug", required: true, }),
  title: field.text({ required: true, }),
  variantTitle: field.text({ required: true, }),
} as const;

export const pricingSnapshotFields = {
  source: field.select({
    labels: {
      base: "قیمت پایه",
      tier: "قیمت تعدادی",
    },
    required: true,
    values: [
      "base",
      "tier"
    ] as const,
  }),
  baseUnitPrice: canonicalMoney("baseUnitPrice"),
  effectiveUnitPrice: canonicalMoney("effectiveUnitPrice"),
  tierId: field.number({ integer: true, minimum: 1, nullable: true, safe: true, }),
  minimumQuantity: field.number({ integer: true, minimum: 1, nullable: true, safe: true, }),
  maximumQuantity: field.number({ integer: true, minimum: 1, nullable: true, safe: true, }),
} as const;

export const orderItemEntity = defineEntity({
  name: "OrderItem",
  fields: {
    order: field.relationship({
      payload: { index: true, },
      relationTo: "orders",
      required: true,
    }),
    product: field.relationship({
      nullable: true,
      payload: { index: true, },
      relationTo: "products",
    }),
    variant: field.relationship({
      nullable: true,
      payload: { index: true, },
      relationTo: "product-variants",
    }),
    quantity: field.number({ integer: true, minimum: 1, required: true, }),
    unitPrice: canonicalMoney("unitPrice"),
    lineTotal: canonicalMoney("lineTotal"),
    pricingTier: field.relationship({
      nullable: true,
      payload: { index: true, },
      relationTo: "pricing-tiers",
    }),
    pricingSnapshot: field.group({ fields: pricingSnapshotFields, required: true, }),
    productSnapshot: field.group({ fields: productSnapshotFields, required: true, }),
  },
});
