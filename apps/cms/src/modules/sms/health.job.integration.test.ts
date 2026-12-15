import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { after, before, test } from "node:test";

import { captureLogs } from "@repo/observability/testing";
import { createLocalReq } from "payload";

import { normalizeIranMobile } from "@nexload-sdk/persian";

import type { SmsSetting } from "../../generated/payload-types";

import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const WINDOW_MS = 900_000;
const testPhones: string[] = [];

function uniquePhone(): string {
  return `+9893${String(randomInt(0, 100_000_000)).padStart(8, "0")}`;
}

async function jobReq(database: Payload): Promise<PayloadRequest> {
  return createLocalReq({ context: { skipRevalidate: true, }, }, database);
}

async function adminPhones(database: Payload): Promise<[string, string]> {
  const phones: [string, string] = [uniquePhone(), uniquePhone()];

  testPhones.push(...phones);
  await database.updateGlobal({
    data: {
      adminPhones: phones.map((phone) => ({ phone, })),
      apiKey: "test-only-provider-key",
      enabled: true,
      events: { adminSmsFailing: { enabled: true, templateName: "template-admin-sms-failing", }, },
    },
    overrideAccess: true,
    slug: "sms-settings",
  });

  return phones;
}

/** Drops every failed message, so a scenario counts only the failures it creates. */
async function clearFailed(database: Payload): Promise<void> {
  await database.delete({
    collection: "sms-messages",
    overrideAccess: true,
    where: { status: { equals: "failed", }, },
  });
}

async function failedMessages(database: Payload, count: number, template = "order-placed"): Promise<void> {
  for (let index = 0; index < count; index += 1) {
    await database.create({
      collection: "sms-messages",
      data: {
        claims: 0,
        heldTries: 0,
        lastError: "PROVIDER_REJECTED",
        mode: "queued",
        receptor: `0912${String(randomInt(0, 10_000_000)).padStart(7, "0")}`,
        status: "failed",
        template,
        tokens: { token: "1042", },
        tries: 5,
      },
      overrideAccess: true,
    });
  }
}

async function alertsFor(database: Payload, phone: string): Promise<{ status: string; tokens: unknown }[]> {
  const found = await database.find({
    collection: "sms-messages",
    depth: 0,
    overrideAccess: true,
    where: {
      and: [
        { receptor: { equals: normalizeIranMobile(phone) ?? phone, }, },
        { template: { equals: "admin-sms-failing", }, },
      ],
    },
  });

  return found.docs.map((row) => ({ status: row.status, tokens: row.tokens, }));
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  let previous: SmsSetting;
  let previousStoredKey: null | string;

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
    await clearFailed(payload);
    await payload.delete({
      collection: "sms-messages",
      overrideAccess: true,
      where: { receptor: { in: testPhones.map((phone) => normalizeIranMobile(phone) ?? phone), }, },
    });
  });

  test("five failed messages queue one alert per admin phone with the count, once per window", async () => {
    const { raiseSmsFailingAlert } = await import("./_failing-alert.service");
    const { readSmsSettings } = await import("./settings.service");
    const phones = await adminPhones(payload);

    await clearFailed(payload);
    await failedMessages(payload, 5);
    // A failed alert of an earlier window is not counted: it would otherwise raise a sixth failure.
    await failedMessages(payload, 1, "admin-sms-failing");
    const settings = await readSmsSettings(await jobReq(payload));
    const now = new Date(Math.floor(Date.now() / WINDOW_MS) * WINDOW_MS + 60_000);

    const queued = await raiseSmsFailingAlert(await jobReq(payload), settings, now);
    const again = await raiseSmsFailingAlert(await jobReq(payload), settings, now);

    assert.equal(queued, 2);
    assert.equal(again, 0);
    for (const phone of phones) {
      assert.deepEqual(await alertsFor(payload, phone), [{ status: "queued", tokens: { token: "۵", }, }]);
    }
  });

  test("four failed messages queue no alert", async () => {
    const { raiseSmsFailingAlert } = await import("./_failing-alert.service");
    const { readSmsSettings } = await import("./settings.service");
    const phones = await adminPhones(payload);

    await clearFailed(payload);
    await failedMessages(payload, 4);
    const settings = await readSmsSettings(await jobReq(payload));

    assert.equal(await raiseSmsFailingAlert(await jobReq(payload), settings), 0);
    assert.deepEqual(await alertsFor(payload, phones[0]), []);
  });

  test("the health run logs the backlog snapshot with the queue counts", async () => {
    const { smsHealthJob } = await import("./health.job");
    const { withCmsJob } = await import("@/shared/lib");
    const { runSmsHealth } = await import("./health.job");

    await adminPhones(payload);
    await clearFailed(payload);
    assert.equal(smsHealthJob.slug, "smsHealth");
    const capture = captureLogs("cms", "trace");
    const req = await jobReq(payload);

    await withCmsJob(req, `smsHealth-${randomUUID()}`, () => runSmsHealth(req));
    const snapshot = capture.lines
      .map((line) => JSON.parse(line) as Record<string, unknown>)
      .find((record) => record.msg === "Commerce queue backlog snapshot");

    assert.ok(snapshot);
    for (const field of ["smsQueued", "smsClaimed", "smsFailed", "outboxPending", "legacyDeliveriesPending"]) {
      assert.equal(typeof snapshot[field], "number", field);
    }
  });
}
