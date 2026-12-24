import type { WidgetServerProps } from "payload";

import { countQueues } from "@/admin/work-queues/count.service";

import { loadWidget } from "./_load-widget.service";
import { QueueRows } from "./_queue-rows.comp";
import { WidgetCard } from "./widget-card.comp";

/** Work that waits for the workshop, the post or an answer. */
export async function OngoingWorkWidget({ permissions, req, user }: WidgetServerProps) {
  const result = await loadWidget("ongoing-work", () => countQueues("ongoing", req.payload, user ?? undefined, permissions));

  return (
    <WidgetCard failed={result.status === "failed"} title="در جریان">
      {result.status === "ready" && (
        <QueueRows counts={result.data} empty="فعلاً کاری در جریان نیست." stage="ongoing" />
      )}
    </WidgetCard>
  );
}
