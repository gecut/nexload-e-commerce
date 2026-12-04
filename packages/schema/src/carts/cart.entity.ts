import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { inverseJoinField } from "../fields/semantic-fields";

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
      payload: { index: true, },
      required: false,
    }),
    customer: field.relationship({
      nullable: true,
      payload: { index: true, },
      relationTo: "customers",
      required: false,
    }),
    status: field.select({
      defaultValue: "active",
      payload: { index: true, },
      values: cartStatuses,
    }),
    items: inverseJoinField(
      "cart-items", "cart"
    ),
  },
});
