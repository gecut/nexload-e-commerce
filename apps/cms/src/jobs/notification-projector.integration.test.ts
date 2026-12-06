import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { after, before, test } from "node:test";

import { createLocalReq } from "payload";

import type { SmsSetting } from "../generated/payload-types";

import { integrationPayload } from "../../test/integration";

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
async function freshAdminPhones(database: Payload): Promise<[string, string]> {
  const phones: [string, string] = [uniquePhone(), uniquePhone()];

  testPhones.push(...phones);

  await database.updateGlobal({
    data: {
      adminPhones: phones.map((phone) => ({ phone, })),
      apiKey: "test-only-provider-key",
      enabled: true,
      events: { adminNewInquiry: { enabled: true, templateName: "template-admin-new-inquiry", }, },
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

async function adminAlertsFor(database: Payload, phones: [string, string]): Promise<number[]> {
  return Promise.all(phones.map(async (phone) => {
    const alerts = await database.count({
      collection: "notification-deliveries",
      overrideAccess: true,
      where: { and: [{ recipient: { equals: phone, }, }, { templateKey: { equals: "admin-new-inquiry", }, }], },
    });

    return alerts.totalDocs;
  }));
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  let previous: SmsSetting;
  // The provider key reads back as a mask through the Local API, which cannot restore it; the database
  // adapter holds the stored (sealed) value and writes it back without field hooks.
  let previousStoredKey: unknown;

  before(async () => {
    previous = await payload.findGlobal({ depth: 0, overrideAccess: true, slug: "sms-settings", });
    previousStoredKey = (await payload.db.findGlobal({ req: await jobReq(payload), slug: "sms-settings", })).apiKey ?? null;
  });

  after(async () => {
    await payload.updateGlobal({
      data: { adminPhones: previous.adminPhones, enabled: previous.enabled, events: previous.events, },
      overrideAccess: true,
      slug: "sms-settings",
    });
    await payload.db.updateGlobal({
      data: { apiKey: previousStoredKey, },
      req: await jobReq(payload),
      slug: "sms-settings",
    });
    // The queued alerts are due now: left behind, a delivery run with a real key would text these numbers.
    await payload.delete({
      collection: "notification-deliveries",
      overrideAccess: true,
      where: { recipient: { in: testPhones, }, },
    });
  });

  test("three inquiries in one hour queue one new-inquiry alert per admin phone", async () => {
    const { projectClaimedNotificationEvent } = await import("./notification-projector.task");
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
    const { projectClaimedNotificationEvent } = await import("./notification-projector.task");
    const adminPhones = await freshAdminPhones(payload);
    const workerId = randomUUID();
    const hourStart = Math.floor(Date.now() / HOUR_MS) * HOUR_MS;

    for (const now of [new Date(hourStart + 60_000), new Date(hourStart + HOUR_MS + 60_000)]) {
      const eventId = await claimedInquiryEvent(payload, workerId);

      await projectClaimedNotificationEvent(await jobReq(payload), eventId, workerId, now);
    }

    assert.deepEqual(await adminAlertsFor(payload, adminPhones), [2, 2]);
  });
}
