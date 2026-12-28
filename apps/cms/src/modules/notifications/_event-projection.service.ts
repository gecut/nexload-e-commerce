import type { NotificationOutboxEvent } from "@repo/contracts/cms";
import type { PayloadRequest } from "payload";

import { computeBalance } from "@repo/schema/custom-orders/pricing";
import { match, P } from "ts-pattern";

import {
  buildSmsTokens,
  claimDispatchKey,
  isUnderSmsDailyLimit,
  readSmsSettings,
  resolveSmsSend,
  type SmsRuntimeSettings,
} from "@/modules/sms";
import { currentCmsLogger, relationId } from "@/shared/lib";
import { maskReceptor, normalizeReceptor } from "@nexload-sdk/sms";
import { enqueueSms } from "@nexload-sdk/sms/payload";

import {
  type EventContext,
  notificationCopy,
  planEventMessages,
  type PlannedMessage,
} from "./message-plan.util";

const INQUIRY_ALERT_WINDOW_MS = 60 * 60_000;
const LOW_STOCK_ALERT_WINDOW_MS = 24 * 60 * 60_000;

function numericOrderId(value: string | number): number {
  const orderId = typeof value === "number" ? value : Number(value);

  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    throw new Error("NOTIFICATION_ORDER_ID_INVALID");
  }

  return orderId;
}

async function orderContext(
  req: PayloadRequest,
  rawOrderId: string | number,
): Promise<NonNullable<EventContext["order"]>> {
  const orderId = numericOrderId(rawOrderId);
  const order = await req.payload.findByID({
    collection: "orders",
    depth: 0,
    id: orderId,
    overrideAccess: true,
    req,
  });
  const customerId = relationId(order.customer);
  const customer = await req.payload.findByID({
    collection: "customers",
    depth: 0,
    id: customerId,
    overrideAccess: true,
    req,
  });
  const payments = await req.payload.find({
    collection: "payments",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    pagination: false,
    req,
    where: { order: { equals: orderId, }, },
  });

  return {
    carrier: order.shippingMethodSnapshot.title,
    customerId,
    customerPhone: customer.phone,
    finalAmount: order.finalAmount,
    id: order.id,
    number: order.number,
    trackingCode: order.trackingCode ?? null,
    wasPaid: (payments.docs[0]?.paidAmount ?? 0) > 0,
  };
}

async function customOrderContext(
  req: PayloadRequest,
  rawCustomOrderId: string | number,
): Promise<NonNullable<EventContext["customOrder"]>> {
  const customOrderId = numericOrderId(rawCustomOrderId);
  const customOrder = await req.payload.findByID({
    collection: "custom-orders",
    depth: 0,
    id: customOrderId,
    overrideAccess: true,
    req,
  });
  const customerId = relationId(customOrder.customer);
  const customer = await req.payload.findByID({
    collection: "customers",
    depth: 0,
    id: customerId,
    overrideAccess: true,
    req,
  });
  const payments = await req.payload.find({
    collection: "payments",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    pagination: false,
    req,
    where: {
      and: [
        { customOrder: { equals: customOrderId, }, },
        { purpose: { equals: "deposit", }, }
      ],
    },
  });
  const depositPaid = payments.docs[0]?.paidAmount ?? 0;

  return {
    balanceAmount: computeBalance({
      adjustmentTotal: customOrder.adjustmentTotal,
      depositPaid,
      orderTotal: customOrder.orderTotal,
      prepaidShipping: customOrder.shippingAmount,
    }),
    carrier: customOrder.shippingMethodSnapshot.title,
    customerId,
    customerPhone: customer.phone,
    id: customOrder.id,
    number: customOrder.number,
    trackingCode: customOrder.trackingCode ?? null,
  };
}

async function eventContext(
  req: PayloadRequest,
  event: NotificationOutboxEvent,
  settings: SmsRuntimeSettings,
): Promise<EventContext> {
  const base: EventContext = { adminPhones: settings.adminPhones, };

  return match(event)
    .with({ type: "inquiry.submitted", }, async ({ payload, }) => {
      const inquiry = await req.payload.findByID({
        collection: "inquiries",
        depth: 0,
        id: payload.inquiryId,
        overrideAccess: true,
        req,
      });

      return { ...base, inquiry: { fullName: inquiry.fullName, }, };
    })
    .with({ type: "inventory.low-stock", }, async ({ payload, }) => {
      const variant = await req.payload.findByID({
        collection: "product-variants",
        depth: 0,
        id: payload.variantId,
        overrideAccess: true,
        req,
      });
      const product = await req.payload.findByID({
        collection: "products",
        depth: 0,
        id: relationId(variant.product),
        overrideAccess: true,
        req,
      });

      return { ...base, variant: { name: `${product.title} ${variant.title}`, }, };
    })
    .with({ type: "refund.opened", }, { type: "refund.settled", }, async ({ payload, }) => ({
      ...base,
      order: await orderContext(req, payload.orderId),
      refund: { amount: payload.amount, },
    }))
    .with(
      { type: "order.cancelled", },
      { type: "order.delivered", },
      { type: "order.expired", },
      { type: "order.placed", },
      { type: "order.processing", },
      { type: "order.shipped", },
      { type: "payment.rejected", },
      { type: "payment.verified", },
      { type: "return.decided", },
      { type: "return.requested", },
      async ({ payload, }) => ({ ...base, order: await orderContext(req, payload.orderId), })
    )
    .with(
      { type: "custom-order.deposit-paid", },
      { type: "custom-order.balance-ready", },
      { type: "custom-order.shipped", },
      async ({ payload, }) => ({ ...base, customOrder: await customOrderContext(req, payload.customOrderId), })
    )
    .exhaustive();
}

/** Masked form for logs; a value that is not a mobile number is fully hidden. */
const maskedPhone = (phone: string): string => maskReceptor(normalizeReceptor(phone) ?? "");

/**
 * Queues one planned SMS on the projector's transaction. The dispatch key makes a replay of the same outbox event
 * (or the same inquiry-alert hour) queue nothing; the daily limit exempts admin recipients only.
 */
export async function ensureSmsMessage(
  req: PayloadRequest,
  dispatchKey: string,
  message: PlannedMessage,
  settings: Pick<SmsRuntimeSettings, "adminPhones" | "dailyLimitPerPhone">,
): Promise<"duplicate" | "queued" | "skipped"> {
  if (!await claimDispatchKey(req, dispatchKey)) return "duplicate";
  const template = message.sms.key;
  const withinLimit = await isUnderSmsDailyLimit(req, settings, message.recipient, {
    exemptAdminPhones: message.audience === "admin",
    overrideAccess: true,
  });

  if (!withinLimit) {
    currentCmsLogger("notification-projector").warn(
      { event: "sms.daily_limit.reached", outcome: "failure", receptor: maskedPhone(message.recipient), template, },
      "SMS not queued: the daily limit for the phone is reached",
    );

    return "skipped";
  }
  // buildSmsTokens yields exactly the tokens each template declares; the per-template input union cannot follow a dynamic key.
  const queued = await enqueueSms(req, {
    template,
    to: message.recipient,
    tokens: buildSmsTokens(message.sms),
  } as Parameters<typeof enqueueSms>[1]);

  if (queued.queued) return "queued";
  currentCmsLogger("notification-projector").warn(
    { event: "sms.message.invalid_receptor", outcome: "failure", receptor: maskedPhone(message.recipient), template, },
    "SMS not queued: the receptor is not a valid mobile number",
  );

  return "skipped";
}

async function ensureCustomerNotification(
  req: PayloadRequest,
  eventId: number,
  eventType: string,
  message: Extract<PlannedMessage, { audience: "customer" }>,
  target: { balanceAmount?: number; id: number; number: string; trackingCode?: string | null },
): Promise<number> {
  const eventKey = `outbox:${eventId}`;
  const existing = await req.payload.find({
    collection: "notifications",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    req,
    where: { eventKey: { equals: eventKey, }, },
  });

  if (existing.docs[0]) return existing.docs[0].id;
  const copy = notificationCopy(message.notificationType, target);
  const created = await req.payload.create({
    collection: "notifications",
    data: {
      actionUrl: copy.actionUrl,
      body: copy.body,
      customOrder: "customOrderId" in message ? message.customOrderId : null,
      customer: message.customerId,
      eventKey,
      metadata: {
        outboxEventId: eventId,
        outboxEventType: eventType,
      },
      order: "orderId" in message ? message.orderId : null,
      readAt: null,
      routeKey: copy.routeKey,
      title: copy.title,
      type: message.notificationType,
    },
    overrideAccess: true,
    req,
  });

  return created.id;
}

/**
 * A new-inquiry alert goes to each admin phone at most once per hour, so public inquiries cannot flood admin
 * phones; later inquiries in the same hour stay visible in the admin panel. A low-stock alert goes out at most once
 * per day for each model: orders that are placed and cancelled take the stock across the level again and again.
 */
function adminDeliveryKey(eventId: number, event: NotificationOutboxEvent, recipient: string, now: Date): string {
  const window = (milliseconds: number) => Math.floor(now.getTime() / milliseconds);

  return match(event)
    .with({ type: "inquiry.submitted", }, () => `inquiry-alert:${window(INQUIRY_ALERT_WINDOW_MS)}:${recipient}`)
    .with(
      { type: "inventory.low-stock", },
      ({ payload, }) => `low-stock-alert:${window(LOW_STOCK_ALERT_WINDOW_MS)}:${payload.variantId}:${recipient}`,
    )
    // Every other event is one alert of its own.
    .with(
      {
        type: P.union(
          "custom-order.balance-ready",
          "custom-order.deposit-paid",
          "custom-order.shipped",
          "order.cancelled",
          "order.delivered",
          "order.expired",
          "order.placed",
          "order.processing",
          "order.shipped",
          "payment.rejected",
          "payment.verified",
          "refund.opened",
          "refund.settled",
          "return.decided",
          "return.requested",
        ),
      },
      () => `outbox:${eventId}:sms:admin:${recipient}`,
    )
    .exhaustive();
}

export async function projectNotificationEvent(
  req: PayloadRequest,
  eventId: number,
  event: NotificationOutboxEvent,
  now: Date,
): Promise<void> {
  const settings = await readSmsSettings(req);
  const context = await eventContext(req, event, settings);

  for (const message of planEventMessages(event, context)) {
    const sends = resolveSmsSend(settings, message.sms.key).send;

    await match(message)
      .with({ audience: "customer", }, async (customer) => {
        const target = "customOrderId" in customer ? context.customOrder : context.order;

        if (!target) throw new Error("NOTIFICATION_CONTEXT_MISSING");
        await ensureCustomerNotification(req, eventId, event.type, customer, target);

        if (sends) await ensureSmsMessage(req, `outbox:${eventId}:sms:customer`, customer, settings);
      })
      .with({ audience: "admin", }, async (admin) => {
        if (sends) await ensureSmsMessage(req, adminDeliveryKey(eventId, event, admin.recipient, now), admin, settings);
      })
      .exhaustive();
  }
}
