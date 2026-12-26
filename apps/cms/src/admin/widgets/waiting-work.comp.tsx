import type { WidgetServerProps } from "payload";

import { countQueues } from "@/admin/work-queues/count.service";

import { QueueRows } from "./_queue-rows.comp";
import { WidgetCard } from "./widget-card.comp";

/** Work that staff can do now. */
export async function WaitingWorkWidget({ permissions, req, user }: WidgetServerProps) {
  // Not through `loadWidget`: each count has a limit of its own and never rejects, so one that fails keeps its row.
  const counts = await countQueues("waiting", req.payload, user ?? undefined, permissions);

  return (
    <WidgetCard title="کارهای منتظر شما">
      <QueueRows counts={counts} empty="فعلاً کاری منتظر شما نیست." stage="waiting" />
    </WidgetCard>
  );
}
