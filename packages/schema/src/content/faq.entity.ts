import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const faqCategoryValues = [
  "general",
  "shipping",
  "orders",
  "pricing"
] as const;

export type FaqCategoryValue = (typeof faqCategoryValues)[number];

export const faqEntity = defineEntity({
  name: "Faq",
  fields: {
    question: field.text({ required: true, trim: true, }),
    answer: field.richText({ schema: z.unknown(), }),
    category: field.select({
      defaultValue: "general",
      payload: { index: true, },
      required: true,
      values: faqCategoryValues,
    }),
    sortOrder: field.number({ defaultValue: 0, integer: true, payload: { index: true, }, }),
    published: field.boolean({ defaultValue: false, payload: { index: true, }, }),
  },
});
