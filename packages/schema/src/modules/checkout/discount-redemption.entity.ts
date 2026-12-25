import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney } from "../fields/index";

export const discountRedemptionEntity = defineEntity({
  name: "DiscountRedemption",
  fields: {
    discount: field.relationship({
      payload: { index: true, label: "کد تخفیف", },
      relationTo: "discounts",
      required: true,
    }),
    customer: field.relationship({
      payload: { index: true, label: "مشتری", },
      relationTo: "customers",
      required: true,
    }),
    order: field.relationship({
      payload: { index: true, label: "سفارش", },
      relationTo: "orders",
      required: true,
    }),
    amount: canonicalMoney("amount", { overrides: { label: "مبلغ تخفیف", }, }),
  },
});
