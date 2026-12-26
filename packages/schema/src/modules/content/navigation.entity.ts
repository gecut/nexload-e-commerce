import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const navigationItemFields = {
  label: field.text({ payload: { label: "عنوان لینک", }, required: true, trim: true, }),
  newTab: field.boolean({ defaultValue: false, payload: { label: "در پنجره دیگری باز شود", }, }),
  url: field.text({
    payload: {
      admin: {
        className: "ltr-field",
        description: "مثلاً \u200E/products، یا یک لینک کامل که با \u200Ehttps://\u200E شروع می‌شود.",
        rtl: false,
      },
      label: "لینک",
    },
    required: true,
    trim: true,
  }),
  sortOrder: field.number({
    defaultValue: 0,
    integer: true,
    payload: { admin: { description: "عدد کوچک‌تر، زودتر دیده می‌شود.", }, label: "ترتیب نمایش", },
  }),
} as const;

export const navigationEntity = defineEntity({
  name: "Navigation",
  fields: {
    items: field.array({
      fields: navigationItemFields,
      maxRows: 20,
      payload: { label: "لینک‌های منو", labels: { plural: "لینک‌ها", singular: "لینک", }, },
    }),
  },
});
