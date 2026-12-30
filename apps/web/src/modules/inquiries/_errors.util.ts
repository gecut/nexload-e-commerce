import { formatNumber } from "@/shared/lib";
import { MOBILE_ERROR_MESSAGES_FA, validateIranMobile } from "@nexload-sdk/persian/mobile";

import { inquiryBounds } from "./_bounds.constants";

type TextField = keyof typeof inquiryBounds;

/** What an inquiry form holds: the phone number, and those of the other fields that the form asks for. */
export type InquiryValues = { [Field in TextField]?: string } & { phone: string };
export type InquiryErrors = { [Field in keyof InquiryValues]?: string };

const textFields = Object.keys(inquiryBounds) as TextField[];

const names: Record<TextField, string> = {
  businessName: "نام مجموعه",
  city: "نام شهر",
  email: "ایمیل",
  fullName: "نام و نام خانوادگی",
  message: "متن",
  monthlyCapacity: "ظرفیت ماهانه",
  productCategories: "گروه محصولات",
  subject: "موضوع",
  website: "نشانی وب‌سایت",
};

// The rule of the contract. The one of the browser lets more through, such as `a@b`.
const emailPattern = /^(?:[\w'+-]+\.)*[\w'+-]*[\w+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/u;

function isWebAddress(value: string): boolean {
  try {
    return Boolean(new URL(value));
  } catch {
    // Not a failure: this is how the browser says that the text is no address.
    return false;
  }
}

function textError(field: TextField, value: string): string | undefined {
  const { maxLength, minLength } = inquiryBounds[field];
  const { length } = value;

  if (length === 0) return minLength > 0 ? `${names[field]} را وارد کنید.` : undefined;
  if (length < minLength) return `${names[field]} باید دست‌کم ${formatNumber(minLength)} نویسه باشد.`;
  if (length > maxLength) return `${names[field]} حداکثر ${formatNumber(maxLength)} نویسه است.`;
  if (field === "email" && !emailPattern.test(value)) return "ایمیل درست نیست.";
  if (field === "website" && !isWebAddress(value)) return "نشانی وب‌سایت درست نیست. آن را کامل و با https:// بنویسید.";

  return undefined;
}

/** Why the shop would refuse an inquiry, for each field that is wrong. The values come without spaces around them. */
export function inquiryErrors(values: InquiryValues): InquiryErrors {
  const errors: InquiryErrors = {};
  // The rule of the SDK: Persian digits, +98, 0098 and 9xxxxxxxxx are accepted.
  const mobile = validateIranMobile(values.phone);

  if (!mobile.ok) errors.phone = MOBILE_ERROR_MESSAGES_FA[mobile.reason];
  for (const field of textFields) {
    const error = textError(field, values[field] ?? "");

    if (field in values && error) errors[field] = error;
  }

  return errors;
}
