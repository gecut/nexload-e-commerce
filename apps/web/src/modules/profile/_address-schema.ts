import { z } from "zod";

import { findProvince, IRAN_PROVINCES } from "@nexload-sdk/persian/geo";
import { iranMobileSchema, postalCodeSchema } from "@nexload-sdk/persian/zod";

import type { Address } from "./_profile-types";

const provinceNames: ReadonlySet<string> = new Set(
  IRAN_PROVINCES.map((province) => province.nameFa),
);

function requiredText(max: number, emptyMessage: string, longMessage: string) {
  return z.string().trim().min(1, emptyMessage).max(max, longMessage);
}

/** The address dialog's values; the API payload comes from `toAddressPayload`. */
export const addressFormSchema = z.object({
  addressLine: z
    .string()
    .trim()
    .min(5, "نشانی باید دست‌کم ۵ نویسه باشد.")
    .max(500, "نشانی حداکثر ۵۰۰ نویسه است."),
  city: requiredText(100, "شهر را وارد کنید.", "نام شهر حداکثر ۱۰۰ نویسه است."),
  label: z.string().trim().max(100, "عنوان نشانی حداکثر ۱۰۰ نویسه است."),
  plaque: requiredText(20, "پلاک را وارد کنید.", "پلاک حداکثر ۲۰ نویسه است."),
  postalCode: postalCodeSchema(),
  province: z
    .string()
    .refine((name) => provinceNames.has(name), "استان را از فهرست انتخاب کنید."),
  recipientFirstName: requiredText(
    100,
    "نام گیرنده را وارد کنید.",
    "نام گیرنده حداکثر ۱۰۰ نویسه است.",
  ),
  recipientLastName: requiredText(
    100,
    "نام خانوادگی گیرنده را وارد کنید.",
    "نام خانوادگی گیرنده حداکثر ۱۰۰ نویسه است.",
  ),
  // E.164 is the canonical stored phone form, and the API accepts it.
  recipientPhone: iranMobileSchema({ format: "e164" }),
  unit: z.string().trim(),
});

export type AddressFormValues = z.input<typeof addressFormSchema>;
export type AddressFormField = keyof AddressFormValues;
type ParsedAddressForm = z.output<typeof addressFormSchema>;

/**
 * The create/update payload. The API input still requires the legacy keys
 * (`receiverName`, `phone`, `fullAddress`); the CMS prefers the snapshot keys.
 */
export function toAddressPayload(values: ParsedAddressForm) {
  return {
    addressLine: values.addressLine,
    city: values.city,
    fullAddress: values.addressLine,
    label: values.label || null,
    phone: values.recipientPhone,
    plaque: values.plaque,
    postalCode: values.postalCode,
    province: values.province,
    receiverName: `${values.recipientFirstName} ${values.recipientLastName}`,
    recipientFirstName: values.recipientFirstName,
    recipientLastName: values.recipientLastName,
    recipientPhone: values.recipientPhone,
    unit: values.unit || null,
  };
}

export type AddressPayload = ReturnType<typeof toAddressPayload>;

function splitReceiverName(name: string): readonly [string, string] {
  const trimmed = name.trim();
  const space = trimmed.indexOf(" ");

  return space === -1
    ? [trimmed, ""]
    : [trimmed.slice(0, space), trimmed.slice(space + 1).trim()];
}

/**
 * The dialog's starting values. A legacy free-text province that does not
 * resolve starts empty, so the customer picks it again from the list.
 */
export function addressFormValues(
  address: Address | null | undefined,
): AddressFormValues {
  if (!address) {
    return {
      addressLine: "",
      city: "",
      label: "",
      plaque: "",
      postalCode: "",
      province: "",
      recipientFirstName: "",
      recipientLastName: "",
      recipientPhone: "",
      unit: "",
    };
  }

  const [firstName, lastName] = splitReceiverName(address.receiverName);

  return {
    addressLine: address.addressLine ?? address.fullAddress,
    city: address.city,
    label: address.label ?? "",
    plaque: address.plaque ?? "",
    postalCode: address.postalCode,
    province: findProvince(address.province)?.nameFa ?? "",
    recipientFirstName: address.recipientFirstName ?? firstName,
    recipientLastName: address.recipientLastName ?? lastName,
    recipientPhone: address.recipientPhone ?? address.phone,
    unit: address.unit ?? "",
  };
}
