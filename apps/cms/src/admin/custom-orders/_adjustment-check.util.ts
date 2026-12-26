import { formatToman } from "@/shared/lib/staff-format.util";
import { toEnglishDigits } from "@nexload-sdk/persian/digits";
import { parseMoney } from "@nexload-sdk/persian/money";
import { stripInvisible } from "@nexload-sdk/persian/text";

/** Digits alone, or in groups of three. In every other place a comma may mean a fraction, as in «125,5». */
const WHOLE_AMOUNT = /^(?:\d+|\d{1,3}(?:[,٬،\s]\d{3})+)$/u;

/**
 * The typed change in toman, or null for a text that is no whole amount other than zero. The minus may stand on
 * either side: in a left-to-right box many people type it after a Persian amount.
 */
export function parseAdjustmentAmount(raw: string): number | null {
  const text = toEnglishDigits(stripInvisible(raw)).trim()
    .replaceAll(/[−–]/gu, "-");
  const digits = text.replace(/^-|-$/u, "").trim();

  if (!WHOLE_AMOUNT.test(digits)) return null;
  const amount = parseMoney(digits.replaceAll(/\D/gu, ""), "IRT")?.amount ?? 0;

  if (amount === 0) return null;

  return text.includes("-") ? -amount : amount;
}

/** The change as it is sent, or the sentence that says what is wrong with it. No order costs less than nothing. */
export function checkAdjustment(
  raw: string,
  total: number,
): { amount: number; ok: true } | { message: string; ok: false } {
  const amount = parseAdjustmentAmount(raw);

  if (amount === null) return { message: "مبلغ را به تومان وارد کنید؛ صفر قبول نیست.", ok: false };
  if (amount < 0 && total + amount < 0) return { message: "این مبلغ از کل مبلغ سفارش بیشتر است.", ok: false };

  return { amount, ok: true };
}

/** An amount in toman with its minus in front. */
export function formatSignedToman(amount: number): string {
  return `${amount < 0 ? "-" : ""}${formatToman(Math.abs(amount))}`;
}

/** What stands below the box while a person types: the change that would be sent, or nothing. */
export function adjustmentReading(raw: string, total: number): string {
  const checked = checkAdjustment(raw, total);

  return checked.ok ? `مبلغی که ثبت می‌شود: ${formatSignedToman(checked.amount)}` : "";
}
