import * as z from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { iranianMobileField, postalCodeField } from "../fields/index";
import { addressBounds } from "./address-bounds.constants";

export { addressBounds } from "./address-bounds.constants";

export const addressSnapshotFields = {
  recipientFirstName: field.text({ ...addressBounds.recipientName, payload: { label: "نام گیرنده", }, required: true, trim: true, }),
  recipientLastName: field.text({ ...addressBounds.recipientName, payload: { label: "نام خانوادگی گیرنده", }, required: true, trim: true, }),
  recipientPhone: iranianMobileField({ label: "شماره موبایل گیرنده", required: true, }),
  province: field.text({ payload: { label: "استان", }, required: true, trim: true, }),
  city: field.text({ ...addressBounds.city, payload: { label: "شهر", }, required: true, trim: true, }),
  postalCode: postalCodeField({ label: "کد پستی", required: true, }),
  addressLine: field.textarea({
    ...addressBounds.addressLine,
    payload: { label: "نشانی کامل", },
    required: true,
    trim: true,
  }),
  plaque: field.text({ ...addressBounds.plaque, payload: { label: "پلاک", }, required: true, trim: true, }),
  unit: field.text({ nullable: true, payload: { label: "واحد", }, trim: true, }),
} as const;

export const addressEntity = defineEntity({
  name: "Address",
  fields: {
    customer: field.relationship({
      payload: { index: true, label: "مشتری", },
      relationTo: "customers",
      required: true,
    }),
    label: field.text({
      ...addressBounds.label,
      nullable: true,
      payload: { label: "نام نشانی", admin: { description: "مثلاً خانه یا محل کار.", }, },
      trim: true,
    }),
    ...addressSnapshotFields,
    // Only an address is written by hand; the order pages show their copy of it without these two hints.
    recipientPhone: iranianMobileField({
      description: "با ۰۹ بنویسید. بعد از ذخیره با ‎+98 نمایش داده می‌شود.",
      label: "شماره موبایل گیرنده",
      required: true,
    }),
    postalCode: postalCodeField({ description: "۱۰ رقم، بدون خط تیره.", label: "کد پستی", required: true, }),
    isDefault: field.boolean({
      defaultValue: false,
      payload: { index: true, label: "نشانی پیش‌فرض", },
    }),
  },
});

export const createAddressInput = z.object({
  customer: addressEntity.fields.customer.schema,
  label: addressEntity.fields.label.schema.optional(),
  receiverName: z.string().trim()
    .min(1),
  phone: addressEntity.fields.recipientPhone.schema,
  province: addressEntity.fields.province.schema,
  city: addressEntity.fields.city.schema,
  postalCode: addressEntity.fields.postalCode.schema,
  fullAddress: z.string().trim()
    .min(1),
  recipientFirstName: addressEntity.fields.recipientFirstName.schema.optional(),
  recipientLastName: addressEntity.fields.recipientLastName.schema.optional(),
  recipientPhone: addressEntity.fields.recipientPhone.schema.optional(),
  addressLine: addressEntity.fields.addressLine.schema.optional(),
  plaque: addressEntity.fields.plaque.schema.optional(),
  unit: addressEntity.fields.unit.schema.optional(),
});

export const updateAddressInput = createAddressInput
  .omit({ customer: true, })
  .partial();

export const addressSnapshotSchema = addressEntity.schema(({ pick, }) => pick([
  "recipientFirstName",
  "recipientLastName",
  "recipientPhone",
  "province",
  "city",
  "postalCode",
  "addressLine",
  "plaque",
  "unit"
]));

export const legacyAddressProjectionFields = {
  receiverName: z.string().trim()
    .min(1),
  phone: addressEntity.fields.recipientPhone.schema,
  fullAddress: z.string().trim()
    .min(1),
} as const;
