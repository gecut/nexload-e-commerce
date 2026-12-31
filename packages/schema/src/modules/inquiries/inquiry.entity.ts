import * as z from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

const iranianPhoneSchema = z.string().trim()
  .regex(/^(?:\+98|0)?9\d{9}$/u);

const optionalEmailSchema = z.union([
  z.literal(""),
  z.email().max(320)
]).optional();

export const inquiryEntity = defineEntity({
  name: "Inquiry",
  fields: {
    kind: field.select({
      labels: { contact: "پیام تماس", supplier: "درخواست همکاری", },
      payload: { index: true, label: "نوع پیام", },
      required: true,
      values: [
        "contact",
        "supplier"
      ] as const,
    }),
    fullName: field.text({ maxLength: 160, payload: { label: "نام و نام خانوادگی", }, required: true, trim: true, }),
    phone: field.text({
      maxLength: 24,
      payload: { label: "شماره موبایل", admin: { className: "ltr-field", rtl: false, }, },
      required: true,
      trim: true,
    }),
    email: field.text({
      lowercase: true,
      maxLength: 320,
      nullable: true,
      payload: { label: "ایمیل", admin: { className: "ltr-field", rtl: false, }, },
      trim: true,
    }),
    subject: field.text({ maxLength: 180, nullable: true, payload: { label: "موضوع", }, trim: true, }),
    message: field.textarea({
      maxLength: 4_000,
      payload: { label: "متن پیام", admin: { description: "متن مشتری است؛ آن را تغییر ندهید.", }, },
      required: true,
      trim: true,
    }),
    businessName: field.text({
      maxLength: 180,
      nullable: true,
      payload: { label: "نام کسب‌وکار", },
      trim: true,
    }),
    city: field.text({ maxLength: 120, nullable: true, payload: { label: "شهر", }, trim: true, }),
    productCategories: field.textarea({
      maxLength: 1_000,
      nullable: true,
      payload: { label: "نوع محصولات تأمین‌کننده", },
      trim: true,
    }),
    monthlyCapacity: field.text({
      maxLength: 120,
      nullable: true,
      payload: { label: "ظرفیت ماهانه", },
      trim: true,
    }),
    website: field.text({
      maxLength: 500,
      nullable: true,
      payload: { label: "وب‌سایت", admin: { className: "ltr-field", rtl: false, }, },
      trim: true,
    }),
    status: field.select({
      defaultValue: "new",
      labels: { "in-review": "در حال بررسی", new: "تازه", rejected: "ردشده", resolved: "رسیدگی‌شده", },
      payload: {
        index: true,
        label: "وضعیت",
        admin: { description: "بعد از جواب دادن، «رسیدگی‌شده» را انتخاب کنید.", },
      },
      required: true,
      values: [
        "new",
        "in-review",
        "resolved",
        "rejected"
      ] as const,
    }),
  },
});

const commonInquiryInputSchema = z.object({
  email: optionalEmailSchema,
  fullName: inquiryEntity.fields.fullName.schema,
  message: inquiryEntity.fields.message.schema,
  phone: iranianPhoneSchema,
});

export const contactInquiryInputSchema = commonInquiryInputSchema.extend({
  subject: z.string().trim()
    .min(2)
    .max(180),
});

export const supplierInquiryInputSchema = commonInquiryInputSchema.extend({
  businessName: z.string().trim()
    .min(2)
    .max(180),
  city: z.string().trim()
    .min(2)
    .max(120),
  monthlyCapacity: z.string().trim()
    .max(120)
    .optional(),
  productCategories: z.string().trim()
    .min(2)
    .max(1_000),
  website: z.union([
    z.literal(""),
    z.url().max(500)
  ]).optional(),
});
