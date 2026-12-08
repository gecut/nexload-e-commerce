import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney } from "../fields/index";

export const decorationMethodEntity = defineEntity({
  name: "DecorationMethod",
  fields: {
    title: field.text({
      payload: { label: "عنوان" },
      required: true,
      trim: true,
    }),
    unitPrice: canonicalMoney("unitPrice", {
      overrides: { label: "هزینه هر عدد (تومان)" },
    }),
    active: field.boolean({
      defaultValue: true,
      payload: { index: true, label: "فعال" },
    }),
    sortOrder: field.number({
      defaultValue: 0,
      integer: true,
      payload: { index: true, label: "ترتیب نمایش" },
    }),
  },
});
