import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { inverseJoinField } from "../semantic-fields";

export const cartEntity = defineEntity({
  name: "Cart",
  fields: {
    customer: field.relationship({
      payload: { index: true, },
      relationTo: "customers",
      required: true,
    }),
    status: field.select({
      defaultValue: "active",
      payload: { index: true, },
      values: [
        "active",
        "converted",
        "abandoned"
      ] as const,
    }),
    items: inverseJoinField(
      "cart-items", "cart"
    ),
  },
});
