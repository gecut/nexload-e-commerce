import type { staffOrderViewSchema } from "@repo/contracts/cms";
import type { z } from "zod";

import { formatJalali } from "@nexload-sdk/persian/date";

type OrderEvent = z.output<typeof staffOrderViewSchema>["events"][number];

const eventTypeLabels = {
  "cancelled": "لغو سفارش",
  "delivered": "تحویل",
  "expired": "انقضای مهلت پرداخت",
  "paid": "پرداخت",
  "payment-attempted": "تلاش برای پرداخت",
  "payment-rejected": "رد پرداخت",
  "placed": "ثبت سفارش",
  "processing": "شروع آماده‌سازی",
  "refunded": "بازپرداخت",
  "shipped": "ارسال",
} as const satisfies Record<OrderEvent["type"], string>;

const actorTypeLabels = {
  customer: "مشتری",
  service: "سرویس",
  staff: "کارمند",
  system: "سیستم",
} as const satisfies Record<OrderEvent["actorType"], string>;

export type OrderActionsEventsProps = { events: OrderEvent[] };

/** The event history of the order, oldest first, with the actor and the Jalali time of each event. */
export const OrderActionsEvents = ({ events, }: OrderActionsEventsProps) => {
  if (events.length === 0) return <p>رویدادی ثبت نشده است.</p>;

  return (
    <ol className="order-actions__events">
      {events.map((event, index) => (
        <li key={`${event.createdAt}-${index}`}>
          <strong>{eventTypeLabels[event.type]}</strong>
          {" — "}
          {actorTypeLabels[event.actorType]}: {event.actorName}
          {" — "}
          <time dateTime={event.createdAt}>
            {formatJalali(event.createdAt, { format: "short", time: "short", timeZone: "Asia/Tehran", })}
          </time>
        </li>
      ))}
    </ol>
  );
};
