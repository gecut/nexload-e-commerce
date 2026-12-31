import { addressBounds } from "@repo/contracts/address-bounds";
import * as z from "zod";

import { formatMobile, formatNumber } from "@/shared/lib";
import { findProvince, IRAN_PROVINCES } from "@nexload-sdk/persian/geo";
import { iranMobileSchema, postalCodeSchema } from "@nexload-sdk/persian/zod";

import type { AccountAddress } from "./profile.types";

const provinceNames: ReadonlySet<string> = new Set(
  IRAN_PROVINCES.map((province) => province.nameFa),
);

type LengthBounds = { readonly maxLength: number; readonly minLength: number };

function tooLongMessage(subject: string, maxLength: number): string {
  return `${subject} حداکثر ${formatNumber(maxLength)} نویسه است.`;
}

/** The entity's trimmed length bounds, with Persian messages. */
function boundedText(
  { maxLength, minLength }: LengthBounds,
  subject: string,
  tooShortMessage: string,
) {
  return z
    .string()
    .trim()
    .min(minLength, tooShortMessage)
    .max(maxLength, tooLongMessage(subject, maxLength));
}

/** The address dialog's values; the API payload comes from `toAddressPayload`. */
export const addressFormSchema = z.object({
  addressLine: boundedText(
    addressBounds.addressLine,
    "نشانی",
    `نشانی باید دست‌کم ${formatNumber(addressBounds.addressLine.minLength)} نویسه باشد.`,
  ),
  city: boundedText(addressBounds.city, "نام شهر", "شهر را وارد کنید."),
  label: z
    .string()
    .trim()
    .max(
      addressBounds.label.maxLength,
      tooLongMessage("عنوان نشانی", addressBounds.label.maxLength),
    ),
  plaque: boundedText(addressBounds.plaque, "پلاک", "پلاک را وارد کنید."),
  postalCode: postalCodeSchema(),
  province: z
    .string()
    .refine((name) => provinceNames.has(name), "استان را از فهرست انتخاب کنید."),
  recipientFirstName: boundedText(
    addressBounds.recipientName,
    "نام گیرنده",
    "نام گیرنده را وارد کنید.",
  ),
  recipientLastName: boundedText(
    addressBounds.recipientName,
    "نام خانوادگی گیرنده",
    "نام خانوادگی گیرنده را وارد کنید.",
  ),
  // E.164 is the canonical stored phone form, and the API accepts it.
  recipientPhone: iranMobileSchema({ format: "e164" }),
  unit: z.string().trim(),
});

export type AddressFormValues = z.input<typeof addressFormSchema>;
export type AddressFormField = keyof AddressFormValues;
export type AddressFieldErrors = Partial<Record<AddressFormField, string>>;
type ParsedAddressForm = z.output<typeof addressFormSchema>;

/** The first message of each invalid field, for the dialog's `FormField.error`. */
export function addressFormFieldErrors(
  error: z.ZodError<ParsedAddressForm>,
): AddressFieldErrors {
  const { fieldErrors } = z.flattenError(error);
  const errors: AddressFieldErrors = {};

  for (const field of addressFormSchema.keyof().options) {
    const message = fieldErrors[field]?.[0];

    if (message !== undefined) errors[field] = message;
  }

  return errors;
}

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
  address: AccountAddress | null | undefined,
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
    recipientPhone: formatMobile(address.recipientPhone ?? address.phone),
    unit: address.unit ?? "",
  };
}
