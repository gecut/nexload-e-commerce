import { formatJalali, parseJalaliDate, TEHRAN_TIME_ZONE } from "@nexload-sdk/persian/date";
import { toEnglishDigits } from "@nexload-sdk/persian/digits";
import { stripInvisible } from "@nexload-sdk/persian/text";

import { startOfTehranDay } from "./tehran-day.util";

type SettlementCheck =
  | { dateError: string | null; ok: false; referenceError: string | null }
  | { ok: true; transferReference: string; transferredAt: string };

/**
 * The time of a transfer that is possible: from the first day, such as the one of the order, until today. The server takes every date and
 * nobody can correct it, so a slip in the year or a Gregorian date must stop here. Days are compared and not times,
 * because a typed date means noon, which may still come today.
 */
function transferTime(date: string, { earliest, now }: { earliest: string; now: Date }): Date | null {
  if (date === "") return now;
  const typed = parseJalaliDate(date);

  if (typed === null) return null;
  const day = startOfTehranDay(typed);
  const isPossible = day >= startOfTehranDay(new Date(earliest)) && day <= startOfTehranDay(now);

  return isPossible ? typed : null;
}

/** «۱۴۰۵/۱۰/۰۱», as staff type it. */
const typedForm = (day: Date | string) => formatJalali(day, { format: "short", timeZone: TEHRAN_TIME_ZONE });

/** Names the days that `transferTime` takes, in the form that it reads. */
function wrongDateSentence({ earliest, now }: { earliest: string; now: Date }): string {
  const first = typedForm(earliest);
  const last = typedForm(now);

  return first === last ? `تاریخ فقط می‌تواند ${last} باشد.` : `تاریخ باید از ${first} تا ${last} باشد.`;
}

/**
 * What the shop records about a transfer to the customer, or the sentences that say what is wrong with the two
 * fields. An empty date means that the money was sent now. The digits of the reference become Latin, as on the
 * receipt of the bank: the server compares it with the ones it has.
 */
export function checkSettlement(
  input: { date: string; reference: string },
  days: { earliest: string; now: Date },
): SettlementCheck {
  const transferReference = toEnglishDigits(stripInvisible(input.reference)).trim();
  const transferredAt = transferTime(stripInvisible(input.date).trim(), days);

  if (transferReference === "" || transferredAt === null) {
    return {
      dateError: transferredAt === null ? wrongDateSentence(days) : null,
      ok: false,
      referenceError: transferReference === "" ? "شماره پیگیری واریز را وارد کنید." : null,
    };
  }

  return { ok: true, transferReference, transferredAt: transferredAt.toISOString() };
}
