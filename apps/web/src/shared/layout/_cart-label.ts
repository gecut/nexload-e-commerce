import { formatNumber } from "@/shared/lib/format";

/** The cart button's accessible name; the visible badge is hidden from assistive technology, so the count is read once. */
export function cartLabel(itemCount: number): string {
  if (itemCount <= 0) return "سبد خرید";

  return `سبد خرید، ${formatNumber(itemCount)} کالا در سبد`;
}
