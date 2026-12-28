import type { PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { SWITCHABLE_SMS_TEMPLATE_KEYS } from "@repo/schema/notifications/sms-template";

import {
  readSmsSettings,
  resolveSmsSend,
  type SmsRuntimeSettings,
} from "./settings.service";

const events = Object.fromEntries(
  SWITCHABLE_SMS_TEMPLATE_KEYS.map((key) => [key, { enabled: true }]),
) as SmsRuntimeSettings["events"];

const ready: SmsRuntimeSettings = {
  adminPhones: [],
  dailyLimitPerPhone: 10,
  enabled: true,
  events,
};

test("resolveSmsSend refuses when SMS is disabled, before any other reason", () => {
  assert.deepEqual(
    resolveSmsSend({ ...ready, enabled: false, events: { ...events, "order-shipped": { enabled: false } } }, "order-shipped"),
    { reason: "disabled", send: false },
  );
});

test("resolveSmsSend refuses an event that is switched off", () => {
  assert.deepEqual(
    resolveSmsSend({ ...ready, events: { ...events, "back-in-stock": { enabled: false } } }, "back-in-stock"),
    { reason: "event-off", send: false },
  );
});

test("resolveSmsSend allows an enabled event", () => {
  assert.deepEqual(resolveSmsSend(ready, "order-shipped"), { send: true });
});

test("resolveSmsSend sends what a customer must always get, also when SMS is disabled", () => {
  assert.deepEqual(resolveSmsSend({ ...ready, enabled: false }, "otp"), { send: true });
  assert.deepEqual(resolveSmsSend({ ...ready, enabled: false }, "account-changed"), { send: true });
});

const fakeRequest = (raw: Record<string, unknown>) => {
  const req = { context: {} as Record<string, unknown> } as unknown as PayloadRequest;
  const calls: Record<string, unknown>[] = [];

  req.payload = {
    findGlobal: async (options: Record<string, unknown>) => {
      calls.push(options);

      return raw;
    },
  } as unknown as PayloadRequest["payload"];

  return { calls, req };
};

test("readSmsSettings reads the switch, the admin phones, the limit and each event switch", async () => {
  const { calls, req } = fakeRequest({
    adminPhones: [{ id: "a", phone: "+989120000000" }],
    dailyLimitPerPhone: 5,
    enabled: true,
    events: { orderShipped: { enabled: true } },
  });
  const settings = await readSmsSettings(req);

  const [call] = calls;

  assert.ok(call);
  assert.equal(call.slug, "sms-settings");
  assert.deepEqual(settings.adminPhones, ["+989120000000"]);
  assert.equal(settings.dailyLimitPerPhone, 5);
  assert.equal(settings.enabled, true);
  assert.deepEqual(settings.events["order-shipped"], { enabled: true });
  assert.deepEqual(settings.events["return-approved"], { enabled: false });
  assert.deepEqual(Object.keys(settings.events).toSorted(), SWITCHABLE_SMS_TEMPLATE_KEYS.toSorted());
});

test("readSmsSettings drops an admin phone that is not a mobile number and keeps the others", async () => {
  const settings = await readSmsSettings(fakeRequest({
    adminPhones: [{ id: "a", phone: "0912" }, { id: "b", phone: "" }, { id: "c", phone: "+989120000000" }],
  }).req);

  assert.deepEqual(settings.adminPhones, ["+989120000000"]);
});

test("readSmsSettings reads an empty document as disabled with the default limit", async () => {
  const settings = await readSmsSettings(fakeRequest({}).req);

  assert.equal(settings.enabled, false);
  assert.equal(settings.dailyLimitPerPhone, 10);
  assert.deepEqual(settings.adminPhones, []);
});
