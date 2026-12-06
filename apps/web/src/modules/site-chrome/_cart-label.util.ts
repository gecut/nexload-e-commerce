import { formatNumber } from "@/shared/lib";

/** The cart button's accessible name; the visible badge is hidden from assistive technology, so the count is read once. */
export function formatCartLabel(itemCount: number): string {
  if (itemCount <= 0) return "سبد خرید";

  return `سبد خرید، ${formatNumber(itemCount)} کالا در سبد`;
}
