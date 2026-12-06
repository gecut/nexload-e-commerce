import type { FieldHook, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { SMS_TEMPLATE_KEYS } from "@repo/schema/notifications/sms-template";

import { cmsEnv } from "../../shared/lib/env.constants";
import { maskSecret, openSecret, sealSecret } from "./secret-box";
import {
  apiKeyAfterRead,
  apiKeyBeforeChange,
  readSmsSettings,
  resolveSmsSend,
  type SmsRuntimeSettings,
} from "./sms-settings";

const KEY = "kavenegar-test-key-1234";
const keyMaterial = cmsEnv.smsSettingsEncryptionKey;

const events = Object.fromEntries(
  SMS_TEMPLATE_KEYS.map((key) => [key, { enabled: true, templateName: key }]),
) as SmsRuntimeSettings["events"];

const ready: SmsRuntimeSettings = {
  adminPhones: [],
  apiKey: KEY,
  dailyLimitPerPhone: 10,
  enabled: true,
  events,
};

const hookArgs = (args: Record<string, unknown>) => ({ context: {}, ...args }) as unknown as Parameters<FieldHook>[0];

test("resolveSmsSend refuses when SMS is disabled, before any other reason", () => {
  assert.deepEqual(
    resolveSmsSend({ ...ready, apiKey: null, enabled: false, events: { ...events, otp: { enabled: false, templateName: null } } }, "otp"),
    { reason: "disabled", send: false },
  );
});

test("resolveSmsSend refuses an event that is switched off before a missing template", () => {
  assert.deepEqual(
    resolveSmsSend({ ...ready, apiKey: null, events: { ...events, otp: { enabled: false, templateName: null } } }, "otp"),
    { reason: "event-off", send: false },
  );
});

test("resolveSmsSend refuses a cleared template name before a missing key", () => {
  assert.deepEqual(
    resolveSmsSend({ ...ready, apiKey: null, events: { ...events, otp: { enabled: true, templateName: null } } }, "otp"),
    { reason: "no-template", send: false },
  );
});

test("resolveSmsSend refuses when there is no provider key", () => {
  assert.deepEqual(resolveSmsSend({ ...ready, apiKey: null }, "otp"), { reason: "no-key", send: false });
});

test("resolveSmsSend returns the key and the template name of the event", () => {
  assert.deepEqual(resolveSmsSend(ready, "order-shipped"), { apiKey: KEY, send: true, template: "order-shipped" });
});

test("saving the masked key keeps the stored sealed key, not the mask", async () => {
  const stored = sealSecret(KEY, keyMaterial);
  const result = await apiKeyBeforeChange(hookArgs({
    previousValue: maskSecret(KEY),
    siblingDocWithLocales: { apiKey: stored },
    value: maskSecret(KEY),
  }));

  assert.equal(result, stored);
});

test("saving an empty key keeps the stored sealed key", async () => {
  const stored = sealSecret(KEY, keyMaterial);

  for (const value of ["", undefined, null]) {
    assert.equal(await apiKeyBeforeChange(hookArgs({ siblingDocWithLocales: { apiKey: stored }, value })), stored);
  }
});

test("saving a new key stores it sealed", async () => {
  const result = await apiKeyBeforeChange(hookArgs({
    siblingDocWithLocales: { apiKey: sealSecret(KEY, keyMaterial) },
    value: " new-provider-key-5678 ",
  }));

  assert.equal(typeof result, "string");
  assert.equal(openSecret(result as string, keyMaterial), "new-provider-key-5678");
});

test("an admin read shows only the mask of the stored key", async () => {
  assert.equal(await apiKeyAfterRead(hookArgs({ value: sealSecret(KEY, keyMaterial) })), "••••1234");
  assert.equal(await apiKeyAfterRead(hookArgs({ value: null })), null);
  assert.equal(await apiKeyAfterRead(hookArgs({ value: "v1.broken.value.x" })), null);
});

test("an internal read returns the sealed key", async () => {
  const stored = sealSecret(KEY, keyMaterial);

  assert.equal(await apiKeyAfterRead(hookArgs({ context: { smsInternal: true }, value: stored })), stored);
});

const fakeRequest = (raw: Record<string, unknown>) => {
  const req = { context: {} as Record<string, unknown> } as unknown as PayloadRequest;
  const calls: Record<string, unknown>[] = [];

  req.payload = {
    findGlobal: async (options: Record<string, unknown>) => {
      calls.push(options);
      // Payload merges the Local API context into req.context.
      Object.assign(req.context, options.context);

      return raw;
    },
  } as unknown as PayloadRequest["payload"];

  return { calls, req };
};

test("readSmsSettings opens the stored key and clears the internal flag afterwards", async () => {
  const { calls, req } = fakeRequest({
    adminPhones: [{ id: "a", phone: "+989120000000" }],
    apiKey: sealSecret(KEY, keyMaterial),
    dailyLimitPerPhone: 5,
    enabled: true,
    events: { orderShipped: { enabled: true, templateName: "shipped-v2" } },
  });
  const settings = await readSmsSettings(req);

  const [call] = calls;

  assert.ok(call);
  assert.equal(call.slug, "sms-settings");
  assert.deepEqual(call.context, { smsInternal: true });
  assert.equal(req.context.smsInternal, undefined);
  assert.equal(settings.apiKey, KEY);
  assert.deepEqual(settings.adminPhones, ["+989120000000"]);
  assert.equal(settings.dailyLimitPerPhone, 5);
  assert.equal(settings.enabled, true);
  assert.deepEqual(settings.events["order-shipped"], { enabled: true, templateName: "shipped-v2" });
  assert.deepEqual(settings.events.otp, { enabled: false, templateName: null });
});

test("readSmsSettings reads an empty document as disabled with the default limit", async () => {
  const settings = await readSmsSettings(fakeRequest({}).req);

  assert.equal(settings.enabled, false);
  assert.equal(settings.dailyLimitPerPhone, 10);
  assert.deepEqual(settings.adminPhones, []);
});

test("readSmsSettings falls back to COMMERCE_SMS_API_KEY when no key is stored or it cannot be opened", async () => {
  const original = cmsEnv.commerceSmsApiKey;

  cmsEnv.commerceSmsApiKey = "environment-key-9999";
  try {
    assert.equal((await readSmsSettings(fakeRequest({ apiKey: null }).req)).apiKey, "environment-key-9999");
    assert.equal(
      (await readSmsSettings(fakeRequest({ apiKey: sealSecret(KEY, "another-key-material-of-enough-length") }).req)).apiKey,
      "environment-key-9999",
    );
  } finally {
    cmsEnv.commerceSmsApiKey = original;
  }
  assert.equal((await readSmsSettings(fakeRequest({ apiKey: null }).req)).apiKey, original || null);
});
