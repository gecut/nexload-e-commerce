import assert from "node:assert/strict";
import test from "node:test";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { SMS_TEMPLATE_KEYS } from "../notifications/index";
import { smsEventFieldName, smsSettingsEntity } from "./sms-settings.entity";

test("every message has a switch, except the login code and the notice about a changed account", () => {
  const events = payloadFields(smsSettingsEntity).field("events");

  assert.ok("fields" in events);
  const switches = events.fields.map((field) => ("name" in field ? field.name : ""));

  assert.deepEqual(
    SMS_TEMPLATE_KEYS.filter((key) => !switches.includes(smsEventFieldName(key))),
    ["otp", "account-changed"]
  );
  assert.equal(switches.length, SMS_TEMPLATE_KEYS.length - 2);
});
