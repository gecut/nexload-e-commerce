import assert from "node:assert/strict";
import test from "node:test";

import { smsTemplateText } from "./sms-template.schema";

test("a stored key is read with the word of its message", () => {
  assert.equal(smsTemplateText("order-shipped"), "ارسال سفارش");
  assert.equal(smsTemplateText("admin-sms-failing"), "مدیر: خطای ارسال پیامک");
});

test("a key that the shop does not know stays as it is stored", () => {
  assert.equal(smsTemplateText("an-older-message"), "an-older-message");
  assert.equal(smsTemplateText("toString"), "toString");
});
