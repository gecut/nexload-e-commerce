import { formatNumber } from "@/shared/lib";

import { reachedQuantity } from "./_quantity-options.util";

type ResultSummaryInput = {
  categoryTitle: null | string;
  /** The quantity in the URL; it snaps down to the stop the quantity ruler shows. */
  quantity: number;
  stops: readonly { quantity: number }[];
  totalItems: number;
};

type ResultSummary = {
  count: string;
  /** The price the cards show, or null when the listing has no quantity stops. */
  detail: null | string;
};

/** The results head: what the two header steps (quantity, category) narrowed the shop to. */
export function resultSummary({
  categoryTitle,
  quantity,
  stops,
  totalItems,
}: ResultSummaryInput): ResultSummary {
  const count = `${formatNumber(totalItems)} مدل${categoryTitle ? ` ${categoryTitle}` : ""}`;

  if (stops.length === 0) return { count, detail: null };

  const stop = reachedQuantity(stops, quantity);

  return {
    count,
    detail: stop === 1 ? "قیمت تکی" : `قیمت برای ${formatNumber(stop)}+ عدد`,
  };
}
