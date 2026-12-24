import { ChevronIcon, Link } from "@payloadcms/ui";

import type { QueueCount } from "@/admin/work-queues/count.service";

import { listUrl } from "@/admin/work-queues/list-url.util";
import { COUNT_FAILED, type QueueStage } from "@/admin/work-queues/queues.constants";
import { formatStaffNumber } from "@/shared/lib/staff-format.util";

type QueueRowsProps = {
  counts: QueueCount[];
  /** Stands here when no queue has work. */
  empty: string;
  stage: QueueStage;
};

/** One row for each queue that has work, and for each one whose count failed: a hidden row would hide work. */
export function QueueRows({ counts, empty, stage }: QueueRowsProps) {
  const rows = counts.filter(({ count }) => count !== 0);

  if (rows.length === 0) return <p className="widget-card__note">{empty}</p>;

  return (
    <ul className="widget-rows">
      {rows.map(({ count, queue }) => (
        <li key={`${queue.collection}:${queue.status}`}>
          <Link
            className="widget-row"
            href={listUrl(queue.collection, { status: { equals: queue.status } })}
            prefetch={false}
          >
            <span className={`queue-count queue-count--${stage}`}>
              {count === null ? "؟" : formatStaffNumber(count)}
            </span>
            <span className="widget-row__text">
              {queue.title}
              {count === null && <span className="widget-row__help">{COUNT_FAILED}</span>}
            </span>
            <ChevronIcon className="widget-row__arrow" direction="left" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
