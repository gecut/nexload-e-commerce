import * as z from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const faqCategoryValues = [
  "general",
  "shipping",
  "orders",
  "pricing"
] as const;

export const faqEntity = defineEntity({
  name: "Faq",
  fields: {
    question: field.text({ payload: { label: "پرسش", }, required: true, trim: true, }),
    answer: field.richText({ payload: { label: "پاسخ", }, schema: z.unknown(), }),
    category: field.select({
      defaultValue: "general",
      labels: {
        general: "عمومی",
        orders: "ثبت و پیگیری سفارش",
        pricing: "قیمت و خرید تعدادی",
        shipping: "ارسال و تحویل",
      },
      payload: { index: true, label: "دسته‌بندی", },
      required: true,
      values: faqCategoryValues,
    }),
    sortOrder: field.number({
      defaultValue: 0,
      integer: true,
      payload: {
        admin: { description: "عدد کوچک‌تر، زودتر دیده می‌شود.", },
        index: true,
        label: "ترتیب نمایش",
      },
    }),
    published: field.boolean({ defaultValue: false, payload: { index: true, label: "نمایش در سایت", }, }),
  },
});
