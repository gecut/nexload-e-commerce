import { formatJalali, TEHRAN_TIME_ZONE } from "@nexload-sdk/persian/date";
import { formatNumber } from "@nexload-sdk/persian/digits";
import { formatIranMobile } from "@nexload-sdk/persian/mobile";
import { type CurrencyUnit, formatMoney, money } from "@nexload-sdk/persian/money";
import { formatRelativeTime } from "@nexload-sdk/persian/relative";

/** What the panel shows where a value is missing or cannot be read. */
export const NO_VALUE = "—";

/** «۱٬۲۵۰» */
export function formatStaffNumber(value: number): string {
  return formatNumber(value);
}

/**
 * «۱٬۲۵۰٬۰۰۰ تومان». Toman are whole: a fraction throws a `RangeError`, so round the sum of an SQL read first. `unit` is
 * the one that the amount is stored in; Rial that are no whole Toman stay Rial.
 */
export function formatToman(value: number, unit: CurrencyUnit = "IRT"): string {
  return formatMoney(money(value, unit), { displayUnit: "IRT" }) ?? formatNumber(value);
}

/** «0912 123 4567» for a stored mobile. Any other number stays as it is stored. */
export function formatStaffMobile(value: string): string {
  return formatIranMobile(value) ?? value;
}

/** «۲ دی ۱۴۰۵، ۱۴:۳۰», on the Tehran clock. */
export function formatStaffDateTime(value: Date | string): string {
  return formatJalali(value, { format: "medium", time: "short", timeZone: TEHRAN_TIME_ZONE }) ?? NO_VALUE;
}

/** «۲ دی ۱۴۰۵», the day in Tehran. */
export function formatStaffDate(value: Date | string): string {
  return formatJalali(value, { format: "medium", timeZone: TEHRAN_TIME_ZONE }) ?? NO_VALUE;
}

/** «۳ ساعت پیش»; from a week on it is the date. */
export function formatAge(value: Date | string, now: Date): string {
  return formatRelativeTime(value, { now, timeZone: TEHRAN_TIME_ZONE }) ?? NO_VALUE;
}
