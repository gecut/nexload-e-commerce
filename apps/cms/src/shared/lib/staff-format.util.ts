import { formatJalali, TEHRAN_TIME_ZONE } from "@nexload-sdk/persian/date";
import { formatNumber } from "@nexload-sdk/persian/digits";
import { formatMoney, money } from "@nexload-sdk/persian/money";
import { formatRelativeTime } from "@nexload-sdk/persian/relative";

/** Stands where a stored value is no date. */
const NO_DATE = "—";

/** «۱٬۲۵۰» */
export function formatStaffNumber(value: number): string {
  return formatNumber(value);
}

/** «۱٬۲۵۰٬۰۰۰ تومان». Toman are whole: a fraction throws a `RangeError`, so round the sum of an SQL read first. */
export function formatToman(value: number): string {
  return formatMoney(money(value, "IRT")) ?? formatNumber(value);
}

/** «۲ دی ۱۴۰۵، ۱۴:۳۰», on the Tehran clock. */
export function formatStaffDateTime(value: Date | string): string {
  return formatJalali(value, { format: "medium", time: "short", timeZone: TEHRAN_TIME_ZONE }) ?? NO_DATE;
}

/** «۲ دی ۱۴۰۵», the day in Tehran. */
export function formatStaffDate(value: Date | string): string {
  return formatJalali(value, { format: "medium", timeZone: TEHRAN_TIME_ZONE }) ?? NO_DATE;
}

/** «۳ ساعت پیش»; from a week on it is the date. */
export function formatAge(value: Date | string, now: Date): string {
  return formatRelativeTime(value, { now, timeZone: TEHRAN_TIME_ZONE }) ?? NO_DATE;
}
