import type { NotificationType } from "@repo/schema";

import { domainOutboxEventSchema, notificationOutboxEventSchema } from "@repo/contracts/cms";

import { formatNumber } from "@nexload-sdk/persian/digits";

type NotificationClassification =
  | { kind: "ignored" }
  | { kind: "invalid" }
  | {
    kind: "notification"
    orderId: number
    type: NotificationType
  };

type NotificationMessage = {
  actionUrl: string
  body: string
  smsTemplate: string
  smsVariables: Record<string, string>
  title: string
};

function numericOrderId(value: string | number): number {
  const orderId = typeof value === "number" ? value : Number(value);

  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    throw new Error("NOTIFICATION_ORDER_ID_INVALID");
  }

  return orderId;
}

const ORDER_EVENT_TYPES = {
  "order.cancelled": "order-cancelled",
  "order.delivered": "order-delivered",
  "order.expired": "order-expired",
  "order.placed": "order-placed",
  "order.processing": "order-processing",
  "order.shipped": "order-shipped",
} as const satisfies Partial<Record<string, NotificationType>>;

export function classifyNotificationEvent(
  type: unknown,
  payload: unknown,
): NotificationClassification {
  const event = notificationOutboxEventSchema.safeParse({ payload, type, });

  if (!event.success) {
    // Domain events (refund.*) are valid outbox rows that carry no notification.
    return domainOutboxEventSchema.safeParse({ payload, type, }).success
      ? { kind: "ignored", }
      : { kind: "invalid", };
  }
  if (event.data.type === "payment.verified") {
    return event.data.payload.succeeded
      ? {
        kind: "notification",
        orderId: numericOrderId(event.data.payload.orderId),
        type: "payment-confirmed",
      }
      : { kind: "ignored", };
  }
  if (event.data.type === "payment.late-confirmed") {
    return {
      kind: "notification",
      orderId: numericOrderId(event.data.payload.orderId),
      type: "payment-late-confirmed",
    };
  }

  // Every remaining outbox event type is an order event with a notification.
  return {
    kind: "notification",
    orderId: numericOrderId(event.data.payload.orderId),
    type: ORDER_EVENT_TYPES[event.data.type],
  };
}

const MESSAGE_COPY: Record<NotificationType, { body: string; title: string }> = {
  "order-cancelled": {
    body: "سفارش شما لغو شد.",
    title: "سفارش لغو شد",
  },
  "order-delivered": {
    body: "سفارش شما تحویل داده شد.",
    title: "سفارش تحویل داده شد",
  },
  "order-expired": {
    body: "مهلت پرداخت سفارش شما به پایان رسید.",
    title: "مهلت پرداخت پایان یافت",
  },
  "order-placed": {
    body: "سفارش شما با موفقیت ثبت شد.",
    title: "سفارش ثبت شد",
  },
  "order-processing": {
    body: "آماده‌سازی سفارش شما آغاز شد.",
    title: "سفارش در حال آماده‌سازی است",
  },
  "order-shipped": {
    body: "سفارش شما ارسال شد.",
    title: "سفارش شما ارسال شد",
  },
  "payment-confirmed": {
    body: "پرداخت سفارش شما تأیید شد.",
    title: "پرداخت تأیید شد",
  },
  "payment-late-confirmed": {
    body: "پرداخت پس از پایان مهلت ثبت شد و در حال بررسی است.",
    title: "پرداخت نیازمند بررسی است",
  },
};

export function notificationMessageFor(
  type: NotificationType,
  orderId: number,
): NotificationMessage {
  const copy = MESSAGE_COPY[type];
  const localizedOrderId = formatNumber(orderId, { grouping: false, });

  return {
    actionUrl: `/account/orders/${orderId}`,
    body: `${copy.body} شماره سفارش: ${localizedOrderId}`,
    smsTemplate: type,
    smsVariables: { orderId: String(orderId), },
    title: copy.title,
  };
}
