import { CalendarMinimalistic } from "@solar-icons/react-perf/category/time/Linear";

import type { ProductPurchase } from "./product-purchase.feature.client";

export type SaleEndProps = NonNullable<ProductPurchase["prices"]["saleEnd"]>;

/** The last moment of a running sale, as a plain fact: no countdown and no hurry. */
export function SaleEnd({ at, text }: SaleEndProps) {
  return (
    <p className="text-event-soft-foreground type-caption flex items-start gap-1.5 font-semibold">
      <CalendarMinimalistic aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>
        قیمت حراج <time dateTime={at}>{text}</time>
      </span>
    </p>
  );
}
