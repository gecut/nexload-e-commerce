import type { NotificationOutboxEvent } from "@repo/contracts/cms";
import type { PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { sealSecret } from "@/modules/sms/secret-box.util";
import { cmsEnv } from "@/shared/lib";

import { projectNotificationEvent } from "./_event-projection.service";
import { notificationCopy, planEventMessages } from "./message-plan.util";

const CUSTOM_ORDER = {
  adjustmentTotal: -50_000,
  customerId: 17,
  customerPhone: "09120000017",
  id: 88,
  number: "NXC-00000088",
  orderTotal: 1_000_000,
  paidDeposit: 300_000,
  shippingAmount: 80_000,
  shippingMethodSnapshot: { title: "پست پیشتاز" },
  trackingCode: "TRK-1234",
} as const;

// balance = 1_000_000 + (-50_000) + 80_000 - 300_000 = 730_000
const EXPECTED_BALANCE = 730_000;

type CreatedRecord = {
  collection: string;
  data: Record<string, unknown>;
};

function createMockReq(options: {
  enabledSwitches?: Partial<Record<"customOrderBalanceReady" | "customOrderDepositPaid" | "customOrderShipped", boolean>>;
  trackingCode?: string | null;
} = {}): { created: CreatedRecord[]; req: PayloadRequest } {
  const created: CreatedRecord[] = [];
  let nextId = 500;
  const sealedKey = sealSecret("test-provider-key", cmsEnv.smsSettingsEncryptionKey);
  const switches = {
    customOrderBalanceReady: false,
    customOrderDepositPaid: false,
    customOrderShipped: false,
    ...options.enabledSwitches,
  };

  const req = {
    context: {},
    payload: {
      create: async (args: { collection: string; data: Record<string, unknown> }) => {
        created.push({ collection: args.collection, data: args.data });
        nextId += 1;

        return { id: nextId, ...args.data };
      },
      find: async (args: { collection: string }) => {
        if (args.collection === "payments") {
          return { docs: [{ paidAmount: CUSTOM_ORDER.paidDeposit }] };
        }

        return { docs: [] };
      },
      findByID: async (args: { collection: string; id: number }) => {
        if (args.collection === "custom-orders") {
          return {
            adjustmentTotal: CUSTOM_ORDER.adjustmentTotal,
            customer: CUSTOM_ORDER.customerId,
            id: args.id,
            number: CUSTOM_ORDER.number,
            orderTotal: CUSTOM_ORDER.orderTotal,
            shippingAmount: CUSTOM_ORDER.shippingAmount,
            shippingMethodSnapshot: CUSTOM_ORDER.shippingMethodSnapshot,
            trackingCode: options.trackingCode === undefined ? CUSTOM_ORDER.trackingCode : options.trackingCode,
          };
        }
        if (args.collection === "customers") {
          return { id: args.id, phone: CUSTOM_ORDER.customerPhone };
        }
        throw new Error(`Unexpected findByID collection: ${args.collection}`);
      },
      findGlobal: async () => ({
        adminPhones: [],
        apiKey: sealedKey,
        dailyLimitPerPhone: 10,
        enabled: true,
        events: {
          customOrderBalanceReady: {
            enabled: switches.customOrderBalanceReady,
            templateName: "custom-order-balance-ready",
          },
          customOrderDepositPaid: {
            enabled: switches.customOrderDepositPaid,
            templateName: "custom-order-deposit-paid",
          },
          customOrderShipped: {
            enabled: switches.customOrderShipped,
            templateName: "custom-order-shipped",
          },
        },
      }),
    },
  } as unknown as PayloadRequest;

  return { created, req };
}

test("planEventMessages maps custom-order milestones to customer messages", () => {
  const context = {
    adminPhones: [],
    customOrder: {
      balanceAmount: EXPECTED_BALANCE,
      carrier: CUSTOM_ORDER.shippingMethodSnapshot.title,
      customerId: CUSTOM_ORDER.customerId,
      customerPhone: CUSTOM_ORDER.customerPhone,
      id: CUSTOM_ORDER.id,
      number: CUSTOM_ORDER.number,
      trackingCode: CUSTOM_ORDER.trackingCode,
    },
  };

  assert.deepEqual(
    planEventMessages({ payload: { customOrderId: CUSTOM_ORDER.id }, type: "custom-order.deposit-paid" }, context),
    [
      {
        audience: "customer",
        customOrderId: CUSTOM_ORDER.id,
        customerId: CUSTOM_ORDER.customerId,
        notificationType: "custom-order-deposit-paid",
        recipient: CUSTOM_ORDER.customerPhone,
        sms: { key: "custom-order-deposit-paid", orderNumber: CUSTOM_ORDER.number },
      },
    ],
  );

  assert.deepEqual(
    planEventMessages({ payload: { customOrderId: CUSTOM_ORDER.id }, type: "custom-order.balance-ready" }, context),
    [
      {
        audience: "customer",
        customOrderId: CUSTOM_ORDER.id,
        customerId: CUSTOM_ORDER.customerId,
        notificationType: "custom-order-balance-ready",
        recipient: CUSTOM_ORDER.customerPhone,
        sms: {
          amount: EXPECTED_BALANCE,
          key: "custom-order-balance-ready",
          orderNumber: CUSTOM_ORDER.number,
        },
      },
    ],
  );

  assert.deepEqual(
    planEventMessages({ payload: { customOrderId: CUSTOM_ORDER.id }, type: "custom-order.shipped" }, context),
    [
      {
        audience: "customer",
        customOrderId: CUSTOM_ORDER.id,
        customerId: CUSTOM_ORDER.customerId,
        notificationType: "custom-order-shipped",
        recipient: CUSTOM_ORDER.customerPhone,
        sms: {
          carrier: CUSTOM_ORDER.shippingMethodSnapshot.title,
          key: "custom-order-shipped",
          orderNumber: CUSTOM_ORDER.number,
          trackingCode: CUSTOM_ORDER.trackingCode,
        },
      },
    ],
  );
});

test("notificationCopy formats custom-order milestones with Persian digits and custom-order-detail route", () => {
  assert.deepEqual(
    notificationCopy("custom-order-deposit-paid", { id: 88, number: "NXC-00000088" }),
    {
      actionUrl: "/profile/custom-orders/88",
      body: "سفارش NXC-۰۰۰۰۰۰۸۸ ثبت شد",
      routeKey: "custom-order-detail",
      title: "سفارش اختصاصی ثبت شد",
    },
  );

  assert.deepEqual(
    notificationCopy("custom-order-balance-ready", {
      balanceAmount: EXPECTED_BALANCE,
      id: 88,
      number: "NXC-00000088",
    }),
    {
      actionUrl: "/profile/custom-orders/88",
      body: "سفارش NXC-۰۰۰۰۰۰۸۸ آماده است؛ باقی‌مانده ۷۳۰٬۰۰۰ تومان",
      routeKey: "custom-order-detail",
      title: "سفارش اختصاصی آماده است",
    },
  );

  assert.deepEqual(
    notificationCopy("custom-order-shipped", {
      id: 88,
      number: "NXC-00000088",
      trackingCode: "TRK-1234",
    }),
    {
      actionUrl: "/profile/custom-orders/88",
      body: "سفارش NXC-۰۰۰۰۰۰۸۸ ارسال شد؛ کد رهگیری: TRK-۱۲۳۴",
      routeKey: "custom-order-detail",
      title: "سفارش اختصاصی ارسال شد",
    },
  );

  assert.deepEqual(
    notificationCopy("custom-order-shipped", {
      id: 88,
      number: "NXC-00000088",
      trackingCode: null,
    }),
    {
      actionUrl: "/profile/custom-orders/88",
      body: "سفارش NXC-۰۰۰۰۰۰۸۸ ارسال شد",
      routeKey: "custom-order-detail",
      title: "سفارش اختصاصی ارسال شد",
    },
  );
});

const CASE_MATRIX: {
  event: NotificationOutboxEvent;
  expectedBody: string;
  expectedTemplateKey: "custom-order-balance-ready" | "custom-order-deposit-paid" | "custom-order-shipped";
  switchName: "customOrderBalanceReady" | "customOrderDepositPaid" | "customOrderShipped";
}[] = [
  {
    event: { payload: { customOrderId: CUSTOM_ORDER.id }, type: "custom-order.deposit-paid" },
    expectedBody: "سفارش NXC-۰۰۰۰۰۰۸۸ ثبت شد",
    expectedTemplateKey: "custom-order-deposit-paid",
    switchName: "customOrderDepositPaid",
  },
  {
    event: { payload: { customOrderId: CUSTOM_ORDER.id }, type: "custom-order.balance-ready" },
    expectedBody: "سفارش NXC-۰۰۰۰۰۰۸۸ آماده است؛ باقی‌مانده ۷۳۰٬۰۰۰ تومان",
    expectedTemplateKey: "custom-order-balance-ready",
    switchName: "customOrderBalanceReady",
  },
  {
    event: { payload: { customOrderId: CUSTOM_ORDER.id }, type: "custom-order.shipped" },
    expectedBody: "سفارش NXC-۰۰۰۰۰۰۸۸ ارسال شد؛ کد رهگیری: TRK-۱۲۳۴",
    expectedTemplateKey: "custom-order-shipped",
    switchName: "customOrderShipped",
  },
];

for (const item of CASE_MATRIX) {
  test(`${item.event.type} creates notification with custom-order-detail and queues SMS when switch is on`, async () => {
    const { created, req } = createMockReq({
      enabledSwitches: { [item.switchName]: true },
    });

    await projectNotificationEvent(req, 101, item.event, new Date("2026-12-08T12:00:00Z"));

    const notifications = created.filter((entry) => entry.collection === "notifications");
    const deliveries = created.filter((entry) => entry.collection === "notification-deliveries");

    assert.equal(notifications.length, 1);
    assert.equal(deliveries.length, 1);
    assert.equal(notifications[0]?.data.routeKey, "custom-order-detail");
    assert.equal(notifications[0].data.actionUrl, `/profile/custom-orders/${CUSTOM_ORDER.id}`);
    assert.equal(notifications[0].data.customOrder, CUSTOM_ORDER.id);
    assert.equal(notifications[0].data.body, item.expectedBody);
    assert.equal(notifications[0].data.type, item.expectedTemplateKey);
    assert.equal(deliveries[0]?.data.templateKey, item.expectedTemplateKey);
    assert.equal(deliveries[0].data.recipient, CUSTOM_ORDER.customerPhone);
  });

  test(`${item.event.type} creates notification with custom-order-detail and queues no SMS when switch is off`, async () => {
    const { created, req } = createMockReq({
      enabledSwitches: { [item.switchName]: false },
    });

    await projectNotificationEvent(req, 102, item.event, new Date("2026-12-08T12:00:00Z"));

    const notifications = created.filter((entry) => entry.collection === "notifications");
    const deliveries = created.filter((entry) => entry.collection === "notification-deliveries");

    assert.equal(notifications.length, 1);
    assert.equal(deliveries.length, 0);
    assert.equal(notifications[0]?.data.routeKey, "custom-order-detail");
    assert.equal(notifications[0].data.actionUrl, `/profile/custom-orders/${CUSTOM_ORDER.id}`);
    assert.equal(notifications[0].data.customOrder, CUSTOM_ORDER.id);
    assert.equal(notifications[0].data.body, item.expectedBody);
  });
}
