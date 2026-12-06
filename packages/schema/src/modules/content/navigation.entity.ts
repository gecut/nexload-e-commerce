import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const navigationItemFields = {
  label: field.text({ required: true, trim: true, }),
  newTab: field.boolean({ defaultValue: false, }),
  url: field.text({ required: true, trim: true, }),
  sortOrder: field.number({ defaultValue: 0, integer: true, }),
} as const;

export const navigationEntity = defineEntity({
  name: "Navigation",
  fields: { items: field.array({ fields: navigationItemFields, maxRows: 20, }), },
});
