import { toEnglishDigits } from "@nexload-sdk/persian/digits";
import { parseMoney } from "@nexload-sdk/persian/money";
import { stripInvisible } from "@nexload-sdk/persian/text";

/** Digits alone, or in groups of three. In every other place a comma may mean a fraction, as in «125,5». */
const WHOLE_AMOUNT = /^(?:\d+|\d{1,3}(?:[,٬،\s]\d{3})+)$/u;

/**
 * The typed amount in toman, or null for a text that is no whole amount other than zero. The minus may stand on
 * either side: in a left-to-right box many people type it after a Persian amount.
 */
export function parseTypedToman(raw: string): number | null {
  const text = toEnglishDigits(stripInvisible(raw)).trim()
    .replaceAll(/[−–]/gu, "-");
  const digits = text.replace(/^-|-$/u, "").trim();

  if (!WHOLE_AMOUNT.test(digits)) return null;
  const amount = parseMoney(digits.replaceAll(/\D/gu, ""), "IRT")?.amount ?? 0;

  if (amount === 0) return null;

  return text.includes("-") ? -amount : amount;
}
