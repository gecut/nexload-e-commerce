import type { WidgetServerProps } from "payload";

import { match } from "ts-pattern";

import { countQueues } from "@/admin/work-queues/count.service";

import { loadWidget } from "./_load-widget.service";
import { QueueRows } from "./_queue-rows.comp";
import { WidgetCard } from "./widget-card.comp";

/** Work that staff can do now. */
export async function WaitingWorkWidget({ permissions, req, user }: WidgetServerProps) {
  const result = await loadWidget("waiting-work", () => countQueues("waiting", req.payload, user ?? undefined, permissions));

  return match(result)
    .with({ status: "failed" }, () => <WidgetCard failed title="کارهای منتظر شما" />)
    .with({ status: "ready" }, ({ data }) => (
      <WidgetCard title="کارهای منتظر شما">
        <QueueRows counts={data} empty="فعلاً کاری منتظر شما نیست." stage="waiting" />
      </WidgetCard>
    ))
    .exhaustive();
}
