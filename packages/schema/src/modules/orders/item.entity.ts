import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney, ltrTextField } from "../fields/index";

export const productSnapshotFields = {
  productId: ltrTextField({ label: "کد داخلی محصول", required: true, }),
  variantId: ltrTextField({ label: "کد داخلی مدل", required: true, }),
  sku: ltrTextField({ label: "کد انبار", required: true, }),
  slug: ltrTextField({ label: "لینک صفحه محصول", required: true, }),
  title: field.text({ payload: { label: "نام محصول", }, required: true, }),
  variantTitle: field.text({ payload: { label: "نام مدل", }, required: true, }),
} as const;

export const pricingSnapshotFields = {
  source: field.select({
    labels: {
      base: "قیمت عادی",
      sale: "قیمت حراج",
      tier: "قیمت خرید تعدادی",
    },
    payload: { label: "نوع قیمت", },
    required: true,
    values: [
      "base",
      "sale",
      "tier"
    ] as const,
  }),
  baseUnitPrice: canonicalMoney("baseUnitPrice", { overrides: { label: "قیمت عادی هر عدد", }, }),
  effectiveUnitPrice: canonicalMoney("effectiveUnitPrice", { overrides: { label: "قیمت نهایی هر عدد", }, }),
  minimumQuantity: field.number({
    integer: true,
    minimum: 1,
    nullable: true,
    payload: { label: "حداقل تعداد برای این قیمت", },
    safe: true,
  }),
  discountBasisPoints: field.number({
    integer: true,
    maximum: 10_000,
    minimum: 1,
    nullable: true,
    payload: { label: "درصد تخفیف", },
    safe: true,
  }),
} as const;

export const orderItemEntity = defineEntity({
  name: "OrderItem",
  fields: {
    order: field.relationship({
      payload: { index: true, label: "سفارش", },
      relationTo: "orders",
      required: true,
    }),
    product: field.relationship({
      nullable: true,
      payload: { index: true, label: "محصول", },
      relationTo: "products",
    }),
    variant: field.relationship({
      nullable: true,
      payload: { index: true, label: "مدل محصول", },
      relationTo: "product-variants",
    }),
    quantity: field.number({ integer: true, minimum: 1, payload: { label: "تعداد", }, required: true, }),
    unitPrice: canonicalMoney("unitPrice", { overrides: { label: "قیمت هر عدد", }, }),
    lineTotal: canonicalMoney("lineTotal", { overrides: { label: "جمع این کالا", }, }),
    pricingSnapshot: field.group({
      fields: pricingSnapshotFields,
      payload: { label: "قیمت هنگام خرید", },
      required: true,
    }),
    productSnapshot: field.group({ fields: productSnapshotFields, payload: { label: "کالا", }, required: true, }),
  },
});
