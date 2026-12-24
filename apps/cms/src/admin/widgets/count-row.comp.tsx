import { COUNT_FAILED, type QueueStage } from "@/admin/work-queues/queues.constants";
import { formatStaffNumber } from "@/shared/lib/staff-format.util";

import { WidgetRow } from "./_widget-row.comp";

type CountRowProps = {
  /** Null when the count failed: the row still leads to the list. */
  count: null | number;
  href: string;
  /** The colour of the number: only work that waits for staff is orange. */
  stage: QueueStage;
  title: string;
};

/** One row of a card in a `ul.widget-rows`: how many entries a list has, and the way to that list. */
export function CountRow({ count, href, stage, title }: CountRowProps) {
  return (
    <WidgetRow href={href}>
      <span className={`queue-count queue-count--${stage}`}>
        {count === null ? "؟" : formatStaffNumber(count)}
      </span>
      <span className="widget-row__text">
        {title}
        {count === null && <span className="widget-row__help">{COUNT_FAILED}</span>}
      </span>
    </WidgetRow>
  );
}
