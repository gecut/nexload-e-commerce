import { CalendarMinimalistic } from "@solar-icons/react-perf/category/time/Linear";

import { saleEndText } from "./_sale-end.util";

/** The last moment of a running sale, as a plain fact: no countdown and no hurry. */
export function SaleEnd({ endsAt }: { endsAt: string }) {
  return (
    <p className="text-event-soft-foreground type-caption flex items-start gap-1.5 font-semibold">
      <CalendarMinimalistic aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>
        قیمت حراج <time dateTime={endsAt}>{saleEndText(endsAt)}</time>
      </span>
    </p>
  );
}
