import { fromJalali, toJalali } from "@nexload-sdk/persian/date";

const DAY_MS = 24 * 60 * 60_000;

/**
 * Midnight in Tehran of the day that holds `now`, or of the day `daysBack` days before it (-1 is tomorrow).
 * Every day has 24 hours: Tehran has no clock change since 2022.
 */
export function startOfTehranDay(now: Date, daysBack = 0): Date {
  const { day, month, year } = toJalali(now);

  return new Date(fromJalali({ day, month, year }).getTime() - daysBack * DAY_MS);
}

/** The last millisecond in Tehran of the day that holds `day`. */
export function endOfTehranDay(day: Date): Date {
  return new Date(startOfTehranDay(day, -1).getTime() - 1);
}
