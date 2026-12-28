import { formatToman } from "@/shared/lib/staff-format.util";
import { parseTypedToman } from "@/shared/lib/typed-toman.util";

/** The change as it is sent, or the sentence that says what is wrong with it. No order costs less than nothing. */
export function checkAdjustment(
  raw: string,
  total: number,
): { amount: number; ok: true } | { message: string; ok: false } {
  const amount = parseTypedToman(raw);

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
