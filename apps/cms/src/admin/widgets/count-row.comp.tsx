import type { StatusTone } from "@/shared/lib/status-tones.constants";

import { COUNT_FAILED } from "@/admin/work-queues/queues.constants";
import { formatStaffNumber } from "@/shared/lib/staff-format.util";

import { WidgetRow } from "./_widget-row.comp";

type CountRowProps = {
  /** Null when the count failed: the row still leads to the list. */
  count: null | number;
  href: string;
  title: string;
  /** The colour of the number: `waiting` is orange, only for work that waits for staff, and `neutral` is grey. */
  tone: Extract<StatusTone, "neutral" | "waiting">;
};

/** One row of a card in a `ul.widget-rows`: how many entries a list has, and the way to that list. */
export function CountRow({ count, href, title, tone }: CountRowProps) {
  return (
    <WidgetRow href={href}>
      {/* The sentence beside it says what «؟» means, as in the rail. */}
      <span aria-hidden={count === null || undefined} className={`queue-count queue-count--${tone}`}>
        {count === null ? "؟" : formatStaffNumber(count)}
      </span>
      <span className="widget-row__text">
        {title}
        {count === null && <span className="widget-row__help">{COUNT_FAILED}</span>}
      </span>
    </WidgetRow>
  );
}
