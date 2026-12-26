import { match } from "ts-pattern";

import type { QueueCount } from "@/admin/work-queues/count.service";
import type { QueueStage } from "@/admin/work-queues/queues.constants";

import { listUrl } from "@/admin/work-queues/list-url.util";

import { CountRow } from "./count-row.comp";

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

  const tone = match(stage)
    .with("ongoing", () => "neutral" as const)
    .with("waiting", () => "waiting" as const)
    .exhaustive();

  return (
    <ul className="widget-rows">
      {rows.map(({ count, queue }) => (
        <CountRow
          count={count}
          href={listUrl(queue.collection, { status: { equals: queue.status } })}
          key={`${queue.collection}:${queue.status}`}
          title={queue.title}
          tone={tone}
        />
      ))}
    </ul>
  );
}
