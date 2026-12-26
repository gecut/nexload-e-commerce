import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { ltrTextField } from "../fields/index";

export const customOrderAdjustmentEntity = defineEntity({
  name: "CustomOrderAdjustment",
  fields: {
    customOrder: field.relationship({
      payload: { index: true, label: "سفارش اختصاصی" },
      relationTo: "custom-orders",
      required: true,
    }),
    amount: field.native({
      payload: {
        admin: { description: "برای کم کردن مبلغ، عدد منفی وارد کنید." },
        label: "مبلغ اضافه یا کم‌شده (تومان)",
        required: true,
        type: "number",
      },
      schema: z.number().int().safe().refine((value) => value !== 0, "مبلغ را وارد کنید؛ صفر قبول نیست."),
    }),
    reason: field.textarea({
      maxLength: 500,
      minLength: 1,
      payload: { label: "دلیل تغییر مبلغ (مشتری این متن را می‌بیند)" },
      required: true,
      trim: true,
    }),
    actorId: ltrTextField({
      label: "کد داخلی انجام‌دهنده",
      required: true,
    }),
    actorName: field.text({
      payload: { label: "انجام‌دهنده" },
      required: true,
      trim: true,
    }),
  },
});
