import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { match } from "ts-pattern";

import { formatJalali } from "@nexload-sdk/persian/date";

type CustomOrderEvent = CustomOrderStaffView["events"][number];

function eventTypeLabel(type: CustomOrderEvent["type"]): string {
  return match(type)
    .with("placed", () => "ثبت سفارش")
    .with("deposit-attempted", () => "تلاش برای پرداخت بیعانه")
    .with("deposit-rejected", () => "رد پرداخت بیعانه")
    .with("deposit-paid", () => "پرداخت بیعانه")
    .with("design-review", () => "شروع بررسی طرح")
    .with("in-production", () => "شروع تولید")
    .with("awaiting-balance", () => "در انتظار تسویه حساب")
    .with("balance-attempted", () => "تلاش برای تسویه حساب")
    .with("balance-rejected", () => "رد پرداخت تسویه")
    .with("ready-to-ship", () => "آماده ارسال")
    .with("shipped", () => "ارسال سفارش")
    .with("delivered", () => "تحویل سفارش")
    .with("cancelled", () => "لغو سفارش")
    .with("expired", () => "انقضای مهلت بیعانه")
    .with("file-replaced", () => "جایگزینی فایل طرح")
    .with("adjustment-added", () => "ثبت تعدیل قیمت")
    .with("refunded", () => "بازپرداخت")
    .exhaustive();
}

function actorTypeLabel(actor: CustomOrderEvent["actor"]): string {
  return match(actor)
    .with("customer", () => "مشتری")
    .with("staff", () => "کارمند")
    .with("system", () => "سیستم")
    .exhaustive();
}

function trackingCodeMetadata(
  metadata: CustomOrderEvent["metadata"],
): { correction: boolean; trackingCode: string } | null {
  const { correction, trackingCode } = metadata;

  if (typeof trackingCode !== "string") return null;

  return { correction: correction === true, trackingCode, };
}

export type CustomOrderEventsProps = { events: CustomOrderEvent[] };

/** The event history of the custom order, oldest first, with actor and Tehran Jalali timestamp. */
export const CustomOrderEvents = ({ events }: CustomOrderEventsProps) => {
  if (events.length === 0) return <p>رویدادی ثبت نشده است.</p>;

  return (
    <ol className="custom-order-actions__events">
      {events.map((event, index) => {
        const tracking = trackingCodeMetadata(event.metadata);
        const label = tracking
          ? (tracking.correction ? "اصلاح کد رهگیری" : "ثبت کد رهگیری")
          : eventTypeLabel(event.type);

        return (
          <li key={`${event.createdAt}-${index}`}>
            <strong>{label}</strong>
            {tracking ? (
              <>
                {" ("}
                <bdi dir="ltr">{tracking.trackingCode}</bdi>
                {")"}
              </>
            ) : null}
            {" — "}
            {actorTypeLabel(event.actor)}: {event.actorName}
            {" — "}
            <time dateTime={event.createdAt}>
              {formatJalali(event.createdAt, { format: "short", time: "short", timeZone: "Asia/Tehran" })}
            </time>
            {event.note ? <span> — {event.note}</span> : null}
          </li>
        );
      })}
    </ol>
  );
};
