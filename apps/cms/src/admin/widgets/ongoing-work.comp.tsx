import type { WidgetServerProps } from "payload";

import { countQueues } from "@/admin/work-queues/count.service";

import { QueueRows } from "./_queue-rows.comp";
import { WidgetCard } from "./widget-card.comp";

/** Work that waits for the workshop, the post or an answer. */
export async function OngoingWorkWidget({ permissions, req, user }: WidgetServerProps) {
  // Not through `loadWidget`: each count has a limit of its own and never rejects, so one that fails keeps its row.
  const counts = await countQueues("ongoing", req.payload, user ?? undefined, permissions);

  return (
    <WidgetCard title="در جریان">
      <QueueRows counts={counts} empty="فعلاً کاری در جریان نیست." stage="ongoing" />
    </WidgetCard>
  );
}
