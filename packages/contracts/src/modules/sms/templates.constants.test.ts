import assert from "node:assert/strict";
import test from "node:test";

import { SMS_TEMPLATE_KEYS } from "@repo/schema/notifications/sms-template";

import { smsTemplates } from "./templates.constants";

// Token names `buildSmsTokens` (CMS `buildSmsTokens`) produces per key; the shop sends "-" for an empty value.
const shopTokens: Record<string, readonly string[]> = {
  otp: ["token"],
  "order-placed": ["token"],
  "payment-confirmed": ["token"],
  "order-processing": ["token"],
  "order-shipped": ["token", "token10", "token2"],
  "order-delivered": ["token"],
  "order-cancelled": ["token"],
  "order-expired": ["token"],
  "payment-not-accepted": ["token"],
  "refund-issued": ["token", "token2"],
  "custom-order-deposit-paid": ["token"],
  "custom-order-balance-ready": ["token", "token2"],
  "custom-order-shipped": ["token", "token10", "token2"],
  "return-approved": ["token"],
  "return-rejected": ["token"],
  "back-in-stock": ["token", "token10", "token20"],
  "account-changed": ["token"],
  "admin-new-order": ["token", "token2"],
  "admin-order-cancelled": ["token"],
  "admin-refund-required": ["token", "token2"],
  "admin-low-stock": ["token", "token10", "token2"],
  "admin-sms-failing": ["token"],
  "admin-new-inquiry": ["token", "token10"],
  "admin-new-return": ["token"],
};

test("defines exactly the 24 shop template keys", () => {
  assert.equal(smsTemplates.names.length, 24);
  assert.deepEqual([...smsTemplates.names].sort(), [...SMS_TEMPLATE_KEYS].sort());
});

test("otp is sensitive and has no other sensitive template", () => {
  const sensitive = smsTemplates.names.filter((name) => smsTemplates.get(name)?.sensitive === true);

  assert.deepEqual(sensitive, ["otp"]);
  assert.equal(smsTemplates.get("otp")?.ttlMs, 600_000);
});

test("event templates have no ttl", () => {
  for (const name of smsTemplates.names) {
    if (name !== "otp") assert.equal(smsTemplates.get(name)?.ttlMs, null, name);
  }
});

test("every kavenegar pattern and mock template equals its key", () => {
  for (const name of smsTemplates.names) {
    const providers = smsTemplates.get(name)?.providers;

    assert.deepEqual(providers, { kavenegar: { pattern: name }, mock: { template: name } }, name);
  }
});

test("tokens match the shop token shapes, all required", () => {
  for (const name of smsTemplates.names) {
    const template = smsTemplates.get(name);

    assert.deepEqual([...(template?.tokens ?? [])], shopTokens[name], name);
    assert.deepEqual([...(template?.optional ?? [])], [], name);
  }
});

test("no template lacks a kavenegar or mock mapping", () => {
  assert.deepEqual(smsTemplates.unmappedFor("kavenegar"), []);
  assert.deepEqual(smsTemplates.unmappedFor("mock"), []);
});
