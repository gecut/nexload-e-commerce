import type { VariantSale } from "@repo/schema";

/** How long before its start the storefront may know a sale: long enough for an open page to switch by itself. */
const NOTICE_MS = 60 * 60_000;

/** The sale when it runs at `now` or starts within one hour. A later sale stays secret, and one that ended is gone. */
export function announcedSale(sale: null | VariantSale, now: Date): null | VariantSale {
  if (sale === null) return null;
  const time = now.getTime();

  return Date.parse(sale.startsAt) <= time + NOTICE_MS && time < Date.parse(sale.endsAt) ? sale : null;
}

/** The first start or end of a sale after `now`, when it comes within one hour. */
export function nextSaleBoundary(sales: Array<null | VariantSale>, now: Date): Date | null {
  const time = now.getTime();
  const boundaries = sales
    .flatMap((sale) => (sale === null ? [] : [Date.parse(sale.startsAt), Date.parse(sale.endsAt)]))
    .filter((boundary) => boundary > time && boundary <= time + NOTICE_MS);

  return boundaries.length === 0 ? null : new Date(Math.min(...boundaries));
}
