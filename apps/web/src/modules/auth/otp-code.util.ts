import { toEnglishDigits } from "@nexload-sdk/persian/digits";

/** What a visitor typed into a code field, as Latin digits only, whatever the keyboard types. */
export function sanitizeOtpCode(input: string): string {
  return toEnglishDigits(input).replace(/\D/gu, "");
}
