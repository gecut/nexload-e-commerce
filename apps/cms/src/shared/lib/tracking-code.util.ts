import { orderBounds } from "@repo/schema/orders/order";

import { toEnglishDigits } from "@nexload-sdk/persian/digits";
import { stripInvisible } from "@nexload-sdk/persian/text";

const { maxLength, minLength, pattern } = orderBounds.trackingCode;

/**
 * The tracking code as it is stored, or the sentence that says what is wrong with it. Digits become Latin, and the
 * spaces and the invisible direction marks of a copied code go. Custom orders have the same bounds.
 */
export function checkTrackingCode(
  text: string,
  required: boolean,
): { code: string; ok: true } | { message: string; ok: false } {
  const code = toEnglishDigits(stripInvisible(text)).trim();

  if (code === "") return required ? { message: "کد رهگیری را بنویسید.", ok: false } : { code, ok: true };
  if (code.length < minLength || code.length > maxLength || !pattern.test(code)) {
    return { message: "کد رهگیری باید ۳ تا ۶۴ حرف انگلیسی، عدد یا خط تیره باشد.", ok: false };
  }

  return { code, ok: true };
}
