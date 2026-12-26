import { formatNumber, toEnglishDigits } from "@nexload-sdk/persian/digits";

/**
 * Sent to the server instead of an entry that cannot be read. It has no digit, because Payload reads a number out of
 * the start of a text: `15 abc` would be saved as 15.
 */
export const UNREADABLE_PERCENT = "مقدار نامعتبر";

/** Reads a typed percent (`15`, `۱٫۰۵`, `15%`) as basis points; an empty entry is `null`. */
export function percentToBasisPoints(text: string): number | null | typeof UNREADABLE_PERCENT {
  const entry = toEnglishDigits(text).replace("٫", ".").trim();

  if (!entry) {
    return null;
  }

  const parts = /^(\d+)(?:\.(\d{1,2}))?\s*[%٪]?$/u.exec(entry);

  if (!parts) {
    return UNREADABLE_PERCENT;
  }

  const [, whole, decimals = ""] = parts;
  const basisPoints = Number(`${whole}${decimals.padEnd(2, "0")}`);

  // A number too long to be exact is refused as well: JSON would turn `Infinity` into `null` and clear the field.
  return Number.isSafeInteger(basisPoints) ? basisPoints : UNREADABLE_PERCENT;
}

export function basisPointsToPercentText(value: number | null | undefined): string {
  return typeof value === "number" ? formatNumber(value / 100, { grouping: false }) : "";
}

/** Names the limits of a field, which are in basis points, as percents. */
export function percentRangeText(minimum: number, maximum: number): string {
  return `عددی بین ${basisPointsToPercentText(minimum)} تا ${basisPointsToPercentText(maximum)} وارد کنید.`;
}
