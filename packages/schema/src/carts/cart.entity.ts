import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { inverseJoinField } from "../fields/semantic-fields";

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
