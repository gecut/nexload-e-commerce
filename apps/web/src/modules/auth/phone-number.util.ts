import { toEnglishDigits } from "@nexload-sdk/persian/digits";

/** What a visitor typed into a mobile field, as at most eleven Latin digits from `0`. */
export function sanitizePhoneNumber(input: string): string {
  let digits = toEnglishDigits(input).replace(/[^0-9]/g, "");

  if (digits.startsWith("0098")) {
    digits = `0${digits.slice(4)}`;
  } else if (digits.startsWith("98") && digits.length > 2) {
    digits = `0${digits.slice(2)}`;
  }

  return digits.slice(0, 11);
}
