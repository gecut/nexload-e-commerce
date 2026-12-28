import { formatJalaliPattern, TEHRAN_TIME_ZONE, toJalali } from "@nexload-sdk/persian/date";

const tehran = { timeZone: TEHRAN_TIME_ZONE };

/**
 * The end of a sale in words: «تا سه‌شنبه ۸ دی، ساعت ۱۸». The end is the first moment without the sale, so an end at
 * midnight reads as the end of the day before it, the last day the customer can buy.
 */
export function saleEndText(endsAt: string): string {
  const { hour, minute } = toJalali(endsAt, tehran);

  if (hour === 0 && minute === 0) {
    return `تا پایان ${formatJalaliPattern(Date.parse(endsAt) - 1, "EEEE d MMMM", tehran) ?? ""}`;
  }

  return `تا ${formatJalaliPattern(endsAt, minute === 0 ? "EEEE d MMMM، ساعت H" : "EEEE d MMMM، ساعت H:mm", tehran) ?? ""}`;
}
