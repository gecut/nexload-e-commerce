import type { NotificationOutboxEvent } from "@repo/contracts/cms";
import type { NotificationRouteKey, NotificationType } from "@repo/schema";

import { match } from "ts-pattern";

import type { SmsTokenData } from "@/modules/sms";

import { formatNumber, toPersianDigits } from "@nexload-sdk/persian/digits";

export type EventContext = {
  adminPhones: string[];
  customOrder?: {
    balanceAmount: number;
    carrier: string;
    customerId: number;
    customerPhone: string;
    id: number;
    number: string;
    trackingCode: string | null;
  };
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
  variant?: { name: string };
};

export type PlannedMessage =
  | { audience: "customer"; customerId: number; notificationType: NotificationType; orderId: number; recipient: string; sms: SmsTokenData }
  | { audience: "customer"; customOrderId: number; customerId: number; notificationType: NotificationType; recipient: string; sms: SmsTokenData }
  | { audience: "admin"; recipient: string; sms: SmsTokenData };

type EventCustomOrder = NonNullable<EventContext["customOrder"]>;
type EventOrder = NonNullable<EventContext["order"]>;

function required<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("NOTIFICATION_CONTEXT_MISSING");

  return value;
}

const toCustomOrderCustomer = (
  customOrder: EventCustomOrder,
  notificationType: NotificationType,
  sms: SmsTokenData,
): PlannedMessage => ({
  audience: "customer",
  customOrderId: customOrder.id,
  customerId: customOrder.customerId,
  notificationType,
  recipient: customOrder.customerPhone,
  sms,
});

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
  key:
    | "order-delivered"
    | "order-expired"
    | "order-placed"
    | "order-processing"
    | "payment-not-accepted"
    | "return-approved"
    | "return-rejected",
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
    .with({ type: "return.requested", }, () => toAdmins(context, {
      key: "admin-new-return",
      orderNumber: required(context.order).number,
    }))
    .with({ type: "return.decided", }, ({ payload, }) => match(payload.status)
      .with("approved", () => orderStatusMessage(context, "return-approved"))
      .with("rejected", () => orderStatusMessage(context, "return-rejected"))
      .exhaustive())
    .with({ type: "inquiry.submitted", }, () => toAdmins(context, {
      key: "admin-new-inquiry",
      senderName: required(context.inquiry).fullName,
    }))
    .with({ type: "inventory.low-stock", }, ({ payload, }) => toAdmins(context, {
      key: "admin-low-stock",
      productName: required(context.variant).name,
      quantity: payload.quantity,
    }))
    .with({ type: "custom-order.deposit-paid", }, () => {
      const customOrder = required(context.customOrder);

      return [toCustomOrderCustomer(customOrder, "custom-order-deposit-paid", {
        key: "custom-order-deposit-paid",
        orderNumber: customOrder.number,
      })];
    })
    .with({ type: "custom-order.balance-ready", }, () => {
      const customOrder = required(context.customOrder);

      return [toCustomOrderCustomer(customOrder, "custom-order-balance-ready", {
        amount: customOrder.balanceAmount,
        key: "custom-order-balance-ready",
        orderNumber: customOrder.number,
      })];
    })
    .with({ type: "custom-order.shipped", }, () => {
      const customOrder = required(context.customOrder);

      return [toCustomOrderCustomer(customOrder, "custom-order-shipped", {
        carrier: customOrder.carrier,
        key: "custom-order-shipped",
        orderNumber: customOrder.number,
        trackingCode: customOrder.trackingCode,
      })];
    })
    .exhaustive();
}

const ORDER_NOTIFICATION_COPY = {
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
  "return-approved": {
    body: "درخواست بازگرداندن کالا تأیید شد. پاسخ فروشگاه را در صفحه سفارش بخوانید.",
    title: "درخواست بازگرداندن کالا تأیید شد",
  },
  "return-rejected": {
    body: "درخواست بازگرداندن کالا رد شد. دلیل آن را در صفحه سفارش بخوانید.",
    title: "درخواست بازگرداندن کالا رد شد",
  },
} as const;

type OrderNotificationType = keyof typeof ORDER_NOTIFICATION_COPY;

function orderCopy(
  type: OrderNotificationType,
  order: { id: number; number: string },
): { actionUrl: string; body: string; routeKey: NotificationRouteKey; title: string } {
  const copy = ORDER_NOTIFICATION_COPY[type];

  return {
    actionUrl: `/profile/orders/${order.id}`,
    body: `${copy.body} شماره سفارش: ${order.number}`,
    routeKey: "order-detail",
    title: copy.title,
  };
}

/** The in-app notification for a customer message; the body names the order by its number. */
export function notificationCopy(
  type: NotificationType,
  order: { balanceAmount?: number; id: number; number: string; trackingCode?: string | null },
): { actionUrl: string; body: string; routeKey: NotificationRouteKey; title: string } {
  return match(type)
    .with("custom-order-deposit-paid", () => ({
      actionUrl: `/profile/custom-orders/${order.id}`,
      body: `سفارش ${toPersianDigits(order.number)} ثبت شد`,
      routeKey: "custom-order-detail" as const,
      title: "سفارش اختصاصی ثبت شد",
    }))
    .with("custom-order-balance-ready", () => ({
      actionUrl: `/profile/custom-orders/${order.id}`,
      body: `سفارش ${toPersianDigits(order.number)} آماده است؛ باقی‌مانده ${formatNumber(order.balanceAmount ?? 0)} تومان`,
      routeKey: "custom-order-detail" as const,
      title: "سفارش اختصاصی آماده است",
    }))
    .with("custom-order-shipped", () => {
      const trackingSuffix = order.trackingCode ? `؛ کد رهگیری: ${toPersianDigits(order.trackingCode)}` : "";

      return {
        actionUrl: `/profile/custom-orders/${order.id}`,
        body: `سفارش ${toPersianDigits(order.number)} ارسال شد${trackingSuffix}`,
        routeKey: "custom-order-detail" as const,
        title: "سفارش اختصاصی ارسال شد",
      };
    })
    .with(
      "order-cancelled",
      "order-delivered",
      "order-expired",
      "order-placed",
      "order-processing",
      "order-shipped",
      "payment-confirmed",
      "payment-not-accepted",
      "refund-issued",
      "return-approved",
      "return-rejected",
      (orderType) => orderCopy(orderType, order),
    )
    .exhaustive();
}
