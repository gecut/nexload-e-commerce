import { formatJalali } from "@nexload-sdk/persian/date";
import * as persianDigits from "@nexload-sdk/persian/digits";
import { normalizeIranMobile } from "@nexload-sdk/persian/mobile";
import * as persianMoney from "@nexload-sdk/persian/money";

const numberFormatter = new Intl.NumberFormat("fa-IR", {
  maximumFractionDigits: 0,
});

export function formatMoney(value: number): string {
  // `money` throws for anything but a safe integer. A render must not throw, so other values keep the Intl output.
  if (!Number.isSafeInteger(value) || value < 0) return `${numberFormatter.format(value)} تومان`;

  return persianMoney.formatMoney(persianMoney.money(value, "IRT")) ?? "";
}

export function formatNumber(value: number): string {
  // Kept Intl: @nexload-sdk/persian formatNumber(-5, { fractionDigits: 0 }) renders '-۵' instead of U+200E U+2212 '۵'.
  return numberFormatter.format(value);
}

/** A number with a fixed count of fraction digits, such as a one-decimal rating average. */
export function formatDecimal(value: number, fractionDigits: number): string {
  return persianDigits.formatNumber(value, { fractionDigits });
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

/** A mobile number as customers write it, `09…`; the API answers in E.164. Any other number stays as it is. */
export function formatMobile(value: string): string {
  return normalizeIranMobile(value) ?? value;
}
