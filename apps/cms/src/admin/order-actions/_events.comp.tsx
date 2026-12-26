import type { staffOrderViewSchema } from "@repo/contracts/cms";
import type { z } from "zod";

import { orderEventLabels } from "@repo/schema/orders/labels";

import { Timeline } from "@/shared/ui/timeline.comp";

type OrderEvent = z.output<typeof staffOrderViewSchema>["events"][number];

export type OrderEventsProps = { events: OrderEvent[] };

/** The history of the order, oldest first. A corrected tracking code is stored as one more shipping, with the code. */
export function OrderEvents({ events }: OrderEventsProps) {
  return (
    <Timeline
      entries={events.map(({ actorName, actorType, createdAt, metadata, type }) => {
        const entry = { actor: actorName, actorType, at: createdAt };

        return typeof metadata.trackingCode === "string"
          ? { ...entry, code: metadata.trackingCode, title: "اصلاح کد رهگیری" }
          : { ...entry, title: orderEventLabels[type] };
      })}
    />
  );
}
