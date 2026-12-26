import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { inverseJoinField } from "../fields/index";

// The status values the field accepts; the CMS lock helpers type a cart's status from the same tuple.
export const cartStatuses = [
  "active",
  "converted",
  "abandoned"
] as const;

export const cartEntity = defineEntity({
  name: "Cart",
  fields: {
    anonymousSessionId: field.text({
      nullable: true,
      payload: { index: true, label: "کد داخلی مهمان", },
      required: false,
    }),
    customer: field.relationship({
      nullable: true,
      payload: { index: true, label: "مشتری", },
      relationTo: "customers",
      required: false,
    }),
    status: field.select({
      defaultValue: "active",
      labels: { abandoned: "رهاشده", active: "فعال", converted: "به سفارش تبدیل شد", },
      payload: { index: true, label: "وضعیت", },
      values: cartStatuses,
    }),
    items: inverseJoinField(
      "cart-items", "cart", "کالاها"
    ),
  },
});
