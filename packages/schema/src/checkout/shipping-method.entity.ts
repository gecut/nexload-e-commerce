import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney } from "../fields/semantic-fields";

export const shippingMethodEntity = defineEntity({
  name: "ShippingMethod",
  fields: {
    code: field.text({
      lowercase: true,
      payload: { index: true, label: "کد", unique: true, },
      required: true,
      trim: true,
    }),
    title: field.text({ required: true, trim: true, }),
    price: canonicalMoney("price"),
    freeAbove: canonicalMoney(
      "freeAbove", { nullable: true, }
    ),
    active: field.boolean({ defaultValue: true, payload: { index: true, }, }),
    deliveryEstimate: field.text({ required: true, trim: true, }),
    sortOrder: field.number({ defaultValue: 0, integer: true, payload: { index: true, }, }),
  },
});
