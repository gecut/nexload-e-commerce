import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { customOrderEventLabels } from "@repo/schema/custom-orders/labels";

import { Timeline } from "@/shared/ui/timeline.comp";

type CustomOrderEvent = CustomOrderStaffView["events"][number];

export type CustomOrderEventsProps = { events: CustomOrderEvent[] };

/** The history of the custom order, oldest first. A saved or corrected tracking code is an event with the code. */
export function CustomOrderEvents({ events }: CustomOrderEventsProps) {
  return (
    <Timeline
      entries={events.map(({ actor, actorName, createdAt, metadata, note, type }) => {
        const entry = { actor: actorName, actorType: actor, at: createdAt, note: note ?? undefined };

        return typeof metadata.trackingCode === "string"
          ? {
              ...entry,
              code: metadata.trackingCode,
              title: metadata.correction === true ? "اصلاح کد رهگیری" : "ثبت کد رهگیری",
            }
          : { ...entry, title: customOrderEventLabels[type] };
      })}
    />
  );
}
