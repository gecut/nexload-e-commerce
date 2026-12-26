import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney } from "../fields/index";

export const decorationMethodEntity = defineEntity({
  name: "DecorationMethod",
  fields: {
    title: field.text({
      payload: { label: "نام روش" },
      required: true,
      trim: true,
    }),
    unitPrice: canonicalMoney("unitPrice", {
      overrides: { label: "هزینه برای هر کلاه" },
    }),
    active: field.boolean({
      defaultValue: true,
      payload: {
        admin: { description: "اگر خاموش باشد، مشتری آن را نمی‌بیند." },
        index: true,
        label: "فعال",
      },
    }),
    sortOrder: field.number({
      defaultValue: 0,
      integer: true,
      payload: {
        admin: { description: "عدد کوچک‌تر، زودتر دیده می‌شود." },
        index: true,
        label: "ترتیب نمایش",
      },
    }),
  },
});
