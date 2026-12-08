import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const hatSizeEntity = defineEntity({
  name: "HatSize",
  fields: {
    title: field.text({
      payload: { label: "عنوان" },
      required: true,
      trim: true,
    }),
    sortOrder: field.number({
      defaultValue: 0,
      integer: true,
      payload: { index: true, label: "ترتیب نمایش" },
    }),
    active: field.boolean({
      defaultValue: true,
      payload: { index: true, label: "فعال" },
    }),
  },
});
