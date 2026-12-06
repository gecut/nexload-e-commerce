import type { SmsTemplateKey } from "@repo/schema/notifications/sms-template";
import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import test from "node:test";

import { SMS_TEMPLATE_KEYS } from "@repo/schema/notifications/sms-template";
import { createLocalReq } from "payload";

import type { SmsRuntimeSettings } from "./settings.service";

import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const PROVIDER_SENT = JSON.stringify({ entries: [{ messageid: 1, }], return: { status: 200, }, });

function uniquePhone(): string {
  return `+9893${String(randomInt(0, 100_000_000)).padStart(8, "0")}`;
}

function providerAnswer(body: string, status = 200): { calls: () => number; fetch: typeof fetch } {
  let calls = 0;
  const fake = (() => {
    calls += 1;

    return Promise.resolve(new Response(body, { status, }));
  }) as unknown as typeof fetch;

  return { calls: () => calls, fetch: fake, };
}

function smsSettings(overrides: Partial<SmsRuntimeSettings> = {}): SmsRuntimeSettings {
  const events = Object.fromEntries(SMS_TEMPLATE_KEYS.map((key) => [
    key,
    { enabled: true, templateName: `template-${key}`, },
  ])) as Record<SmsTemplateKey, { enabled: boolean; templateName: string | null }>;

  return {
    adminPhones: [],
    apiKey: "test-key",
    dailyLimitPerPhone: 10,
    enabled: true,
    events,
    ...overrides,
  };
}

async function jobReq(database: Payload): Promise<PayloadRequest> {
  return createLocalReq({ context: { skipRevalidate: true, }, }, database);
}

async function claimedDelivery(
  database: Payload,
  workerId: string,
  data: { recipient: string; templateKey: "order-placed" | null },
): Promise<number> {
  const created = await database.create({
    collection: "notification-deliveries",
    data: {
      attempts: 1,
      channel: "sms",
      claimedAt: new Date().toISOString(),
      claimedBy: workerId,
      idempotencyKey: `test:${randomUUID()}`,
      nextAttemptAt: new Date().toISOString(),
      notification: null,
      provider: "kavenegar",
      recipient: data.recipient,
      status: "processing",
      templateKey: data.templateKey,
      tokens: { token: "NX-1001", },
    },
    overrideAccess: true,
  });

  return created.id;
}

/**
 * Makes the next `count` transactions on this database fail their first statement, once each:
 * a database write that throws after the provider already answered.
 */
function failNextWrites(database: Payload, count: number): void {
  const adapter = database.db as unknown as {
    beginTransaction: (...args: unknown[]) => Promise<null | number | string>
    sessions: Record<string, { db: { execute: (...args: unknown[]) => Promise<unknown> } }>
  };
  const original = adapter.beginTransaction;
  let remaining = count;

  adapter.beginTransaction = async (...args) => {
    remaining -= 1;
    if (remaining === 0) adapter.beginTransaction = original;
    const id = await original.apply(adapter, args);
    const session = adapter.sessions[String(id)];

    if (session) {
      const execute = session.db.execute;

      session.db.execute = () => {
        session.db.execute = execute;

        return Promise.reject(new Error("TEST_WRITE_FAILED"));
      };
    }

    return id;
  };
}

function providerAnswerThen(body: string, after: () => void): { calls: () => number; fetch: typeof fetch } {
  let calls = 0;
  const fake = (() => {
    calls += 1;
    after();

    return Promise.resolve(new Response(body, { status: 200, }));
  }) as unknown as typeof fetch;

  return { calls: () => calls, fetch: fake, };
}

async function readDelivery(database: Payload, id: number) {
  return database.findByID({ collection: "notification-deliveries", depth: 0, id, overrideAccess: true, });
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("a provider answer with message id 1 marks the delivery sent with provider reference 1", async () => {
    const { processClaimedSmsDelivery } = await import("./_delivery-send.service");
    const workerId = randomUUID();
    const id = await claimedDelivery(payload, workerId, { recipient: uniquePhone(), templateKey: "order-placed", });
    const provider = providerAnswer(PROVIDER_SENT);

    const result = await processClaimedSmsDelivery(await jobReq(payload), id, workerId, smsSettings(), provider.fetch);
    const delivery = await readDelivery(payload, id);

    assert.equal(result, "sent");
    assert.equal(delivery.status, "sent");
    assert.equal(delivery.providerReference, "1");
    assert.equal(delivery.lastError ?? null, null);
  });

  test("a sent answer whose write fails ends uncertain and is never sent again", async () => {
    const { processClaimedSmsDelivery } = await import("./_delivery-send.service");
    const workerId = randomUUID();
    const id = await claimedDelivery(payload, workerId, { recipient: uniquePhone(), templateKey: "order-placed", });
    const provider = providerAnswerThen(PROVIDER_SENT, () => failNextWrites(payload, 1));

    await processClaimedSmsDelivery(await jobReq(payload), id, workerId, smsSettings(), provider.fetch);
    await processClaimedSmsDelivery(await jobReq(payload), id, workerId, smsSettings(), provider.fetch);
    const delivery = await readDelivery(payload, id);

    assert.equal(delivery.status, "uncertain");
    assert.equal(delivery.lastError, "SMS_DELIVERY_UNCERTAIN");
    assert.equal(provider.calls(), 1);
  });

  test("a provider answer whose writes all fail stays claimed and the stale claim ends uncertain", async () => {
    const { processClaimedSmsDelivery } = await import("./_delivery-send.service");
    const { recoverStaleSmsDeliveries } = await import("./delivery.job");
    const workerId = randomUUID();
    const id = await claimedDelivery(payload, workerId, { recipient: uniquePhone(), templateKey: "order-placed", });
    const provider = providerAnswerThen(PROVIDER_SENT, () => failNextWrites(payload, 2));

    const result = await processClaimedSmsDelivery(await jobReq(payload), id, workerId, smsSettings(), provider.fetch);
    const claimed = await readDelivery(payload, id);

    await recoverStaleSmsDeliveries(await jobReq(payload), new Date(Date.now() + 24 * 60 * 60_000));
    const recovered = await readDelivery(payload, id);

    assert.equal(result, "failed");
    assert.equal(claimed.status, "processing");
    assert.equal(recovered.status, "uncertain");
    assert.equal(provider.calls(), 1);
  });

  test("a provider refusal fails the delivery with the provider code", async () => {
    const { processClaimedSmsDelivery } = await import("./_delivery-send.service");
    const workerId = randomUUID();
    const id = await claimedDelivery(payload, workerId, { recipient: uniquePhone(), templateKey: "order-placed", });
    const provider = providerAnswer(JSON.stringify({ return: { status: 424, }, }), 400);

    await processClaimedSmsDelivery(await jobReq(payload), id, workerId, smsSettings(), provider.fetch);
    const delivery = await readDelivery(payload, id);

    assert.equal(delivery.status, "failed");
    assert.equal(delivery.lastError, "SMS_PROVIDER_REFUSED_424");
    assert.equal(delivery.providerStatus, "424");
  });

  test("a row without a template key fails as a legacy delivery and calls no provider", async () => {
    const { processClaimedSmsDelivery } = await import("./_delivery-send.service");
    const workerId = randomUUID();
    const id = await claimedDelivery(payload, workerId, { recipient: uniquePhone(), templateKey: null, });
    const provider = providerAnswer(PROVIDER_SENT);

    await processClaimedSmsDelivery(await jobReq(payload), id, workerId, smsSettings(), provider.fetch);
    const delivery = await readDelivery(payload, id);

    assert.equal(delivery.status, "failed");
    assert.equal(delivery.lastError, "SMS_LEGACY_DELIVERY");
    assert.equal(provider.calls(), 0);
  });

  test("a disabled master switch fails the delivery as skipped and calls no provider", async () => {
    const { processClaimedSmsDelivery } = await import("./_delivery-send.service");
    const workerId = randomUUID();
    const id = await claimedDelivery(payload, workerId, { recipient: uniquePhone(), templateKey: "order-placed", });
    const provider = providerAnswer(PROVIDER_SENT);

    await processClaimedSmsDelivery(
      await jobReq(payload), id, workerId, smsSettings({ enabled: false, }), provider.fetch,
    );
    const delivery = await readDelivery(payload, id);

    assert.equal(delivery.status, "failed");
    assert.equal(delivery.lastError, "SMS_SKIPPED_DISABLED");
    assert.equal(provider.calls(), 0);
  });

  test("a phone at the daily limit fails the delivery with SMS_DAILY_LIMIT", async () => {
    const { processClaimedSmsDelivery } = await import("./_delivery-send.service");
    const phone = uniquePhone();
    const first = randomUUID();
    const firstId = await claimedDelivery(payload, first, { recipient: phone, templateKey: "order-placed", });

    await processClaimedSmsDelivery(
      await jobReq(payload), firstId, first, smsSettings({ dailyLimitPerPhone: 1, }), providerAnswer(PROVIDER_SENT).fetch,
    );
    const second = randomUUID();
    const secondId = await claimedDelivery(payload, second, { recipient: phone, templateKey: "order-placed", });
    const provider = providerAnswer(PROVIDER_SENT);

    await processClaimedSmsDelivery(
      await jobReq(payload), secondId, second, smsSettings({ dailyLimitPerPhone: 1, }), provider.fetch,
    );
    const delivery = await readDelivery(payload, secondId);

    assert.equal(delivery.status, "failed");
    assert.equal(delivery.lastError, "SMS_DAILY_LIMIT");
    assert.equal(provider.calls(), 0);
  });

  test("an admin phone is exempt from the daily limit", async () => {
    const { processClaimedSmsDelivery } = await import("./_delivery-send.service");
    const phone = uniquePhone();
    const settings = smsSettings({ adminPhones: [phone], dailyLimitPerPhone: 1, });
    const first = randomUUID();
    const firstId = await claimedDelivery(payload, first, { recipient: phone, templateKey: "order-placed", });

    await processClaimedSmsDelivery(await jobReq(payload), firstId, first, settings, providerAnswer(PROVIDER_SENT).fetch);
    const second = randomUUID();
    const secondId = await claimedDelivery(payload, second, { recipient: phone, templateKey: "order-placed", });

    const result = await processClaimedSmsDelivery(
      await jobReq(payload), secondId, second, settings, providerAnswer(PROVIDER_SENT).fetch,
    );

    assert.equal(result, "sent");
  });

  test("five recent failures queue one admin-sms-failing delivery per admin phone, once per window", async () => {
    const { processClaimedSmsDelivery } = await import("./_delivery-send.service");
    const { raiseSmsFailingAlert } = await import("./_failing-alert.service");
    const settings = smsSettings({ adminPhones: [uniquePhone(), uniquePhone()], });

    for (let index = 0; index < 5; index += 1) {
      const workerId = randomUUID();
      const id = await claimedDelivery(payload, workerId, { recipient: uniquePhone(), templateKey: "order-placed", });
      const refused = providerAnswer(JSON.stringify({ return: { status: 424, }, }), 400);

      await processClaimedSmsDelivery(await jobReq(payload), id, workerId, settings, refused.fetch);
    }
    const now = new Date();

    const queued = await raiseSmsFailingAlert(await jobReq(payload), settings, now);
    const again = await raiseSmsFailingAlert(await jobReq(payload), settings, now);
    const bucket = Math.floor(now.getTime() / 900_000);
    const alert = await payload.find({
      collection: "notification-deliveries",
      depth: 0,
      overrideAccess: true,
      where: { idempotencyKey: { equals: `sms-failing:${bucket}:${settings.adminPhones[0]}`, }, },
    });

    assert.equal(queued, 2);
    assert.equal(again, 0);
    assert.deepEqual(
      alert.docs.map((row) => [row.templateKey, row.status]),
      [["admin-sms-failing", "pending"]],
    );
  });
}
