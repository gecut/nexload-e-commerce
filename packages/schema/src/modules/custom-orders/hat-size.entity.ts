import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const hatSizeEntity = defineEntity({
  name: "HatSize",
  fields: {
    title: field.text({
      payload: { label: "نام سایز" },
      required: true,
      trim: true,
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
    active: field.boolean({
      defaultValue: true,
      payload: {
        admin: { description: "اگر خاموش باشد، مشتری آن را نمی‌بیند." },
        index: true,
        label: "فعال",
      },
    }),
  },
});
