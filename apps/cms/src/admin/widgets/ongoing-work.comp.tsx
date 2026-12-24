import type { WidgetServerProps } from "payload";

import { match } from "ts-pattern";

import { countQueues } from "@/admin/work-queues/count.service";

import { loadWidget } from "./_load-widget.service";
import { QueueRows } from "./_queue-rows.comp";
import { WidgetCard } from "./widget-card.comp";

/** Work that waits for the workshop, the post or an answer. */
export async function OngoingWorkWidget({ permissions, req, user }: WidgetServerProps) {
  const result = await loadWidget("ongoing-work", () => countQueues("ongoing", req.payload, user ?? undefined, permissions));

  return match(result)
    .with({ status: "failed" }, () => <WidgetCard failed title="در جریان" />)
    .with({ status: "ready" }, ({ data }) => (
      <WidgetCard title="در جریان">
        <QueueRows counts={data} empty="فعلاً کاری در جریان نیست." stage="ongoing" />
      </WidgetCard>
    ))
    .exhaustive();
}
