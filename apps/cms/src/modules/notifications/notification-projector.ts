import type { NotificationOutboxEvent } from "@repo/contracts/cms";
import type { NotificationType } from "@repo/schema";

import { match } from "ts-pattern";

import type { SmsTokenData } from "../sms/sms-tokens";

export type EventContext = {
  adminPhones: string[];
  inquiry?: { fullName: string };
  order?: {
    carrier: string;
    customerId: number;
    customerPhone: string;
    finalAmount: number;
    id: number;
    number: string;
    trackingCode: string | null;
    wasPaid: boolean;
  };
  refund?: { amount: number };
};

export type PlannedMessage =
  | { audience: "customer"; customerId: number; notificationType: NotificationType; orderId: number; recipient: string; sms: SmsTokenData }
  | { audience: "admin"; recipient: string; sms: SmsTokenData };

type EventOrder = NonNullable<EventContext["order"]>;

function required<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("NOTIFICATION_CONTEXT_MISSING");

  return value;
}

const toCustomer = (
  order: EventOrder,
  notificationType: NotificationType,
  sms: SmsTokenData,
): PlannedMessage => ({
  audience: "customer",
  customerId: order.customerId,
  notificationType,
  orderId: order.id,
  recipient: order.customerPhone,
  sms,
});

const toAdmins = (context: EventContext, sms: SmsTokenData): PlannedMessage[] =>
  context.adminPhones.map((recipient) => ({ audience: "admin", recipient, sms, }));

/** An order-status message whose only token is the order number. */
function orderStatusMessage(
  context: EventContext,
  key: "order-delivered" | "order-expired" | "order-placed" | "order-processing" | "payment-not-accepted",
): PlannedMessage[] {
  const order = required(context.order);

  return [toCustomer(order, key, { key, orderNumber: order.number, })];
}

/** Maps one domain event to its customer message and its admin messages (one per admin phone). */
export function planEventMessages(
  event: NotificationOutboxEvent,
  context: EventContext,
): PlannedMessage[] {
  return match(event)
    .with({ type: "order.placed", }, () => orderStatusMessage(context, "order-placed"))
    .with({ type: "order.processing", }, () => orderStatusMessage(context, "order-processing"))
    .with({ type: "order.delivered", }, () => orderStatusMessage(context, "order-delivered"))
    .with({ type: "order.expired", }, () => orderStatusMessage(context, "order-expired"))
    .with({ type: "payment.rejected", }, () => orderStatusMessage(context, "payment-not-accepted"))
    .with({ type: "order.shipped", }, () => {
      const order = required(context.order);

      return [toCustomer(order, "order-shipped", {
        carrier: order.carrier,
        key: "order-shipped",
        orderNumber: order.number,
        trackingCode: order.trackingCode,
      })];
    })
    .with({ type: "payment.verified", }, ({ payload, }) => {
      if (!payload.succeeded) return [];
      const order = required(context.order);

      return [
        toCustomer(order, "payment-confirmed", { key: "payment-confirmed", orderNumber: order.number, }),
        ...toAdmins(context, { amount: order.finalAmount, key: "admin-new-order", orderNumber: order.number, }),
      ];
    })
    .with({ type: "order.cancelled", }, () => {
      const order = required(context.order);
      const customer = toCustomer(order, "order-cancelled", { key: "order-cancelled", orderNumber: order.number, });

      return order.wasPaid
        ? [customer, ...toAdmins(context, { key: "admin-order-cancelled", orderNumber: order.number, })]
        : [customer];
    })
    .with({ type: "refund.opened", }, () => {
      const order = required(context.order);

      return toAdmins(context, {
        amount: required(context.refund).amount,
        key: "admin-refund-required",
        orderNumber: order.number,
      });
    })
    .with({ type: "refund.settled", }, () => {
      const order = required(context.order);

      return [toCustomer(order, "refund-issued", {
        amount: required(context.refund).amount,
        key: "refund-issued",
        orderNumber: order.number,
      })];
    })
    .with({ type: "inquiry.submitted", }, () => toAdmins(context, {
      key: "admin-new-inquiry",
      senderName: required(context.inquiry).fullName,
    }))
    .exhaustive();
}

const NOTIFICATION_COPY: Record<NotificationType, { body: string; title: string }> = {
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
  "payment-not-accepted": {
    body: "پرداخت این سفارش ثبت نشد. مبلغ به‌صورت خودکار به حساب شما برمی‌گردد.",
    title: "پرداخت ثبت نشد",
  },
  "refund-issued": {
    body: "مبلغ بازگشتی این سفارش به حساب شما واریز شد.",
    title: "بازگشت وجه انجام شد",
  },
};

/** The in-app notification for a customer message; the body names the order by its number. */
export function notificationCopy(
  type: NotificationType,
  order: { id: number; number: string },
): { actionUrl: string; body: string; routeKey: "order-detail"; title: string } {
  const copy = NOTIFICATION_COPY[type];

  return {
    actionUrl: `/profile/orders/${order.id}`,
    body: `${copy.body} شماره سفارش: ${order.number}`,
    routeKey: "order-detail",
    title: copy.title,
  };
}
