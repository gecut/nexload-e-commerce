import type { WidgetServerProps } from "payload";

import { countQueues } from "@/admin/work-queues/count.service";

import { loadWidget } from "./_load-widget.service";
import { QueueRows } from "./_queue-rows.comp";
import { WidgetCard } from "./widget-card.comp";

/** Work that staff can do now. */
export async function WaitingWorkWidget({ permissions, req, user }: WidgetServerProps) {
  const result = await loadWidget("waiting-work", () => countQueues("waiting", req.payload, user ?? undefined, permissions));

  return (
    <WidgetCard failed={result.status === "failed"} title="کارهای منتظر شما">
      {result.status === "ready" && (
        <QueueRows counts={result.data} empty="فعلاً کاری منتظر شما نیست." stage="waiting" />
      )}
    </WidgetCard>
  );
}
