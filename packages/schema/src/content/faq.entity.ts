import { defineEntity, field } from "@nexload-sdk/payload-schema";
import { z } from "zod";

export const faqEntity = defineEntity({
  name: "Faq",
  fields: {
    question: field.text({ required: true, trim: true, }),
    answer: field.richText({ schema: z.unknown(), }),
    sortOrder: field.number({ defaultValue: 0, integer: true, payload: { index: true, }, }),
    published: field.boolean({ defaultValue: false, payload: { index: true, }, }),
  },
});
