import { parseJalaliDate } from "@nexload-sdk/persian/date";
import { toEnglishDigits } from "@nexload-sdk/persian/digits";
import { stripInvisible } from "@nexload-sdk/persian/text";

type SettlementCheck =
  | { dateError: string | null; ok: false; referenceError: string | null }
  | { ok: true; transferReference: string; transferredAt: string };

/**
 * What the shop records about a transfer to the customer, or the sentences that say what is wrong with the two
 * fields. An empty date means that the money was sent now. The digits of the reference become Latin, as on the
 * receipt of the bank: the server compares it with the ones it has.
 */
export function checkSettlement(input: { date: string; reference: string }, now: Date): SettlementCheck {
  const transferReference = toEnglishDigits(stripInvisible(input.reference)).trim();
  const transferredAt = input.date.trim() === "" ? now : parseJalaliDate(input.date);

  if (transferReference === "" || transferredAt === null) {
    return {
      dateError: transferredAt === null ? "تاریخ معتبر نیست. مثلاً ۱۴۰۵/۱۰/۳۰ بنویسید." : null,
      ok: false,
      referenceError: transferReference === "" ? "شماره پیگیری واریز را وارد کنید." : null,
    };
  }

  return { ok: true, transferReference, transferredAt: transferredAt.toISOString() };
}
