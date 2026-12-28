import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { after, before, test } from "node:test";

import { captureLogs } from "@repo/observability/testing";
import { createLocalReq } from "payload";

import { normalizeIranMobile } from "@nexload-sdk/persian";

import type { SmsSetting } from "../../generated/payload-types";

import { createFixtureCustomer, createFixtureCustomOrder, createFixtureOrder, createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const HOUR_MS = 60 * 60_000;

/** Every admin phone a test configured, so `after()` can remove the alerts queued for them. */
const testPhones: string[] = [];

function uniquePhone(): string {
  return `+9893${String(randomInt(0, 100_000_000)).padStart(8, "0")}`;
}

async function jobReq(database: Payload): Promise<PayloadRequest> {
  return createLocalReq({ context: { skipRevalidate: true, }, }, database);
}

/** Turns the new-inquiry alert on for two fresh admin phones, so each test counts only its own alerts. */
async function freshAdminPhones(
  database: Payload,
  options: { dailyLimitPerPhone?: number; events?: NonNullable<SmsSetting["events"]> } = {},
): Promise<[string, string]> {
  const phones: [string, string] = [uniquePhone(), uniquePhone()];

  testPhones.push(...phones);

  await database.updateGlobal({
    data: {
      adminPhones: phones.map((phone) => ({ phone, })),
      dailyLimitPerPhone: options.dailyLimitPerPhone ?? 100,
      enabled: true,
      events: options.events ?? { adminNewInquiry: { enabled: true, }, },
    },
    overrideAccess: true,
    slug: "sms-settings",
  });

  return phones;
}

/** One contact inquiry and its `inquiry.submitted` outbox row, already claimed by `workerId`. */
async function claimedInquiryEvent(database: Payload, workerId: string): Promise<number> {
  const inquiry = await database.create({
    collection: "inquiries",
    data: {
      fullName: "Sara Ahmadi",
      kind: "contact",
      message: "Hello there",
      phone: "09120000000",
      status: "new",
      subject: "Order",
    },
    overrideAccess: true,
  });
  const event = await database.create({
    collection: "outbox-events",
    data: {
      aggregate: "inquiry",
      aggregateId: String(inquiry.id),
      attempts: 1,
      claimedAt: new Date().toISOString(),
      claimedBy: workerId,
      nextAttemptAt: new Date().toISOString(),
      payload: { inquiryId: inquiry.id, },
      status: "processing",
      type: "inquiry.submitted",
    },
    overrideAccess: true,
  });

  return event.id;
}

/** The `sms-messages` rows queued for a phone, optionally of one template. */
async function messagesFor(database: Payload, phone: string, template?: string): Promise<number> {
  const messages = await database.count({
    collection: "sms-messages",
    overrideAccess: true,
    where: {
      and: [
        { receptor: { equals: normalizeIranMobile(phone) ?? phone, }, },
        ...(template === undefined ? [] : [{ template: { equals: template, }, }]),
      ],
    },
  });

  return messages.totalDocs;
}

async function adminAlertsFor(database: Payload, phones: [string, string]): Promise<number[]> {
  return Promise.all(phones.map((phone) => messagesFor(database, phone, "admin-new-inquiry")));
}

/** A customer with one order and its claimed outbox event of `type`. */
async function claimedOrderEvent(
  database: Payload,
  workerId: string,
  type: "order.placed" | "payment.verified",
): Promise<{ customerPhone: string; eventId: number }> {
  const customer = await createFixtureCustomer(database);

  testPhones.push(customer.phone);
  const variant = await createFixtureVariant(database, { stockQuantity: 5, });
  const order = await createFixtureOrder(database, { customer, finalAmount: 50_000, items: [{ quantity: 1, variant, }], });
  const event = await database.create({
    collection: "outbox-events",
    data: {
      aggregate: "order",
      aggregateId: String(order.id),
      attempts: 1,
      claimedAt: new Date().toISOString(),
      claimedBy: workerId,
      nextAttemptAt: new Date().toISOString(),
      payload: type === "payment.verified" ? { orderId: order.id, paymentId: 1, succeeded: true, } : { orderId: order.id, },
      status: "processing",
      type,
    },
    overrideAccess: true,
  });

  return { customerPhone: customer.phone, eventId: event.id };
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  let previous: SmsSetting;

  before(async () => {
    previous = await payload.findGlobal({ depth: 0, overrideAccess: true, slug: "sms-settings", });
  });

  after(async () => {
    await payload.updateGlobal({
      data: { adminPhones: previous.adminPhones, enabled: previous.enabled, events: previous.events, },
      overrideAccess: true,
      slug: "sms-settings",
    });
    // The queued messages are due now: left behind, a worker with a real key would text these numbers.
    await payload.delete({
      collection: "sms-messages",
      overrideAccess: true,
      where: { receptor: { in: testPhones.map((phone) => normalizeIranMobile(phone) ?? phone), }, },
    });
  });

  test("three inquiries in one hour queue one new-inquiry alert per admin phone", async () => {
    const { projectClaimedNotificationEvent } = await import("./projector.job");
    const adminPhones = await freshAdminPhones(payload);
    const workerId = randomUUID();
    const now = new Date(Math.floor(Date.now() / HOUR_MS) * HOUR_MS + 60_000);
    const outcomes: string[] = [];

    for (let index = 0; index < 3; index += 1) {
      const eventId = await claimedInquiryEvent(payload, workerId);

      outcomes.push(await projectClaimedNotificationEvent(await jobReq(payload), eventId, workerId, now));
    }

    assert.deepEqual(outcomes, ["delivered", "delivered", "delivered"]);
    assert.deepEqual(await adminAlertsFor(payload, adminPhones), [1, 1]);
  });

  test("inquiries in two different hours queue one new-inquiry alert per admin phone each", async () => {
    const { projectClaimedNotificationEvent } = await import("./projector.job");
    const adminPhones = await freshAdminPhones(payload);
    const workerId = randomUUID();
    const hourStart = Math.floor(Date.now() / HOUR_MS) * HOUR_MS;

    for (const now of [new Date(hourStart + 60_000), new Date(hourStart + HOUR_MS + 60_000)]) {
      const eventId = await claimedInquiryEvent(payload, workerId);

      await projectClaimedNotificationEvent(await jobReq(payload), eventId, workerId, now);
    }

    assert.deepEqual(await adminAlertsFor(payload, adminPhones), [2, 2]);
  });

  test("order.placed queues one order-placed message; a replay queues nothing more", async () => {
    const { projectClaimedNotificationEvent } = await import("./projector.job");

    await freshAdminPhones(payload, {
      events: { orderPlaced: { enabled: true, }, },
    });
    const workerId = randomUUID();
    const { customerPhone, eventId } = await claimedOrderEvent(payload, workerId, "order.placed");

    assert.equal(await projectClaimedNotificationEvent(await jobReq(payload), eventId, workerId), "delivered");
    assert.equal(await messagesFor(payload, customerPhone, "order-placed"), 1);

    // The same outbox event again (a redispatch): the dispatch key holds the row at one.
    await payload.update({
      collection: "outbox-events",
      data: { claimedBy: workerId, status: "processing", },
      id: eventId,
      overrideAccess: true,
    });
    assert.equal(await projectClaimedNotificationEvent(await jobReq(payload), eventId, workerId), "delivered");
    assert.equal(await messagesFor(payload, customerPhone, "order-placed"), 1);
  });

  test("a switched-off event queues no message", async () => {
    const { projectClaimedNotificationEvent } = await import("./projector.job");

    await freshAdminPhones(payload, {
      events: { orderPlaced: { enabled: false, }, },
    });
    const workerId = randomUUID();
    const { customerPhone, eventId } = await claimedOrderEvent(payload, workerId, "order.placed");

    assert.equal(await projectClaimedNotificationEvent(await jobReq(payload), eventId, workerId), "delivered");
    assert.equal(await messagesFor(payload, customerPhone), 0);
  });

  test("a customer over the daily limit gets no message and a masked warn log", async () => {
    const { projectClaimedNotificationEvent } = await import("./projector.job");

    await freshAdminPhones(payload, {
      dailyLimitPerPhone: 1,
      events: { orderPlaced: { enabled: true, }, },
    });
    const workerId = randomUUID();
    const first = await claimedOrderEvent(payload, workerId, "order.placed");
    const capture = captureLogs("cms", "trace");

    await projectClaimedNotificationEvent(await jobReq(payload), first.eventId, workerId);
    assert.equal(await messagesFor(payload, first.customerPhone), 1);

    // A second event for the same customer: the first message already uses the limit of one.
    const order = await payload.find({ collection: "orders", limit: 1, overrideAccess: true, where: { "customerSnapshot.phone": { equals: first.customerPhone, }, }, });
    const second = await payload.create({
      collection: "outbox-events",
      data: {
        aggregate: "order",
        aggregateId: String(order.docs[0]?.id),
        attempts: 1,
        claimedAt: new Date().toISOString(),
        claimedBy: workerId,
        nextAttemptAt: new Date().toISOString(),
        payload: { orderId: order.docs[0]?.id, },
        status: "processing",
        type: "order.processing",
      },
      overrideAccess: true,
    });

    await payload.updateGlobal({
      data: { events: { orderProcessing: { enabled: true, }, }, },
      overrideAccess: true,
      slug: "sms-settings",
    });
    await projectClaimedNotificationEvent(await jobReq(payload), second.id, workerId);

    assert.equal(await messagesFor(payload, first.customerPhone), 1);
    const limited = capture.lines
      .map((line) => JSON.parse(line) as Record<string, unknown>)
      .find((record) => record.event === "sms.daily_limit.reached");

    assert.ok(limited);
    assert.equal(limited.level, "warn");
    assert.equal(limited.template, "order-processing");
    assert.match(String(limited.receptor), /^09\*{5}\d{4}$/u);
    assert.ok(!JSON.stringify(limited).includes(normalizeIranMobile(first.customerPhone) ?? ""));
  });

  test("payment.verified queues the customer message and one admin message per admin phone", async () => {
    const { projectClaimedNotificationEvent } = await import("./projector.job");

    const adminPhones = await freshAdminPhones(payload, {
      events: {
        adminNewOrder: { enabled: true, },
        paymentConfirmed: { enabled: true, },
      },
    });
    const workerId = randomUUID();
    const { customerPhone, eventId } = await claimedOrderEvent(payload, workerId, "payment.verified");

    assert.equal(await projectClaimedNotificationEvent(await jobReq(payload), eventId, workerId), "delivered");
    assert.equal(await messagesFor(payload, customerPhone, "payment-confirmed"), 1);
    assert.deepEqual(
      await Promise.all(adminPhones.map((phone) => messagesFor(payload, phone, "admin-new-order"))),
      [1, 1],
    );
  });

  test("custom-order.deposit-paid queues one custom-order-deposit-paid message for the customer", async () => {
    const { projectClaimedNotificationEvent } = await import("./projector.job");

    await freshAdminPhones(payload, {
      events: { customOrderDepositPaid: { enabled: true, }, },
    });
    const workerId = randomUUID();
    const customer = await createFixtureCustomer(payload);

    testPhones.push(customer.phone);
    const customOrder = await createFixtureCustomOrder(payload, { customer, });
    const event = await payload.create({
      collection: "outbox-events",
      data: {
        aggregate: "custom-order",
        aggregateId: String(customOrder.id),
        attempts: 1,
        claimedAt: new Date().toISOString(),
        claimedBy: workerId,
        nextAttemptAt: new Date().toISOString(),
        payload: { customOrderId: customOrder.id, },
        status: "processing",
        type: "custom-order.deposit-paid",
      },
      overrideAccess: true,
    });

    assert.equal(await projectClaimedNotificationEvent(await jobReq(payload), event.id, workerId), "delivered");
    assert.equal(await messagesFor(payload, customer.phone, "custom-order-deposit-paid"), 1);
  });

  test("inventory.low-stock alerts each admin phone once a day for the same model", async () => {
    const { projectClaimedNotificationEvent } = await import("./projector.job");
    const adminPhones = await freshAdminPhones(payload, { events: { adminLowStock: { enabled: true, }, }, });
    const workerId = randomUUID();
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const project = async (variantId: number, now: Date) => {
      const event = await payload.create({
        collection: "outbox-events",
        data: {
          aggregate: "product-variant",
          aggregateId: String(variantId),
          attempts: 1,
          claimedAt: new Date().toISOString(),
          claimedBy: workerId,
          nextAttemptAt: new Date().toISOString(),
          payload: { quantity: 3, variantId, },
          status: "processing",
          type: "inventory.low-stock",
        },
        overrideAccess: true,
      });

      return projectClaimedNotificationEvent(await jobReq(payload), event.id, workerId, now);
    };
    const queued = () => Promise.all(adminPhones.map((phone) => messagesFor(payload, phone, "admin-low-stock")));
    const morning = new Date("2026-12-28T06:00:00Z");

    assert.equal(await project(variant.id, morning), "delivered");
    assert.deepEqual(await queued(), [1, 1]);
    assert.equal(await project(variant.id, new Date(morning.getTime() + 2 * HOUR_MS)), "delivered");
    assert.deepEqual(await queued(), [1, 1]);
    assert.equal(await project(variant.id, new Date(morning.getTime() + 24 * HOUR_MS)), "delivered");
    assert.deepEqual(await queued(), [2, 2]);
  });
}
