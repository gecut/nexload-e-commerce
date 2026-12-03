import { formatJalali } from "@nexload-sdk/persian/date";
import { formatMoney as formatPersianMoney, money } from "@nexload-sdk/persian/money";
import { formatRelativeTime } from "@nexload-sdk/persian/relative";

const numberFormatter = new Intl.NumberFormat("fa-IR", {
  maximumFractionDigits: 0,
});

export function formatMoney(value: number): string {
  // `money` throws for anything but a safe integer. A render must not throw, so other values keep the Intl output.
  if (!Number.isSafeInteger(value) || value < 0) return `${numberFormatter.format(value)} تومان`;

  return formatPersianMoney(money(value, "IRT")) ?? "";
}

export function formatNumber(value: number): string {
  // Kept Intl: @nexload-sdk/persian formatNumber(-5, { fractionDigits: 0 }) renders '-۵' instead of U+200E U+2212 '۵'.
  return numberFormatter.format(value);
}

export function formatPaddedNumber(value: number, digits = 2): string {
  return new Intl.NumberFormat("fa-IR", {
    minimumIntegerDigits: digits,
    useGrouping: false,
  }).format(value);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "";

  return formatJalali(value, { format: "medium" }) ?? "";
}

export function formatRelative(
  value: string | null | undefined,
  now?: string | Date | number,
): string {
  if (!value) return "";

  return formatRelativeTime(value, now === undefined ? undefined : { now }) ?? "";
}
