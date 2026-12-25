import assert from "node:assert/strict";
import test from "node:test";

import { checkCodeToSave, checkCodeToSend } from "./_code-to-send.util";

const EMPTY = "کد رهگیری را بنویسید.";

void test("a new or changed code goes along with the shipping, in its stored form", () => {
  assert.deepEqual(checkCodeToSend(" ۱۲۳۴-AB ", { required: true, stored: null }), { ok: true, trackingCode: "1234-AB" });
  assert.deepEqual(checkCodeToSend("1234-AC", { required: false, stored: "1234-AB" }), { ok: true, trackingCode: "1234-AC" });
});

void test("the stored code is not sent again: a colleague may have saved a newer one meanwhile", () => {
  assert.deepEqual(checkCodeToSend("1234-AB", { required: true, stored: "1234-AB" }), { ok: true, trackingCode: undefined });
  assert.deepEqual(checkCodeToSend(" ۱۲۳۴-AB", { required: false, stored: "1234-AB" }), { ok: true, trackingCode: undefined });
});

void test("an empty box ships only when no code is needed and none is stored", () => {
  assert.deepEqual(checkCodeToSend("", { required: false, stored: null }), { ok: true, trackingCode: undefined });
  assert.deepEqual(checkCodeToSend("", { required: true, stored: null }), { message: EMPTY, ok: false });
  assert.deepEqual(checkCodeToSend("", { required: false, stored: "1234-AB" }), { message: EMPTY, ok: false });
});

void test("a wrong code never ships", () => {
  assert.equal(checkCodeToSend("ab", { required: false, stored: null }).ok, false);
});

void test("the button that only saves needs a code, sends a new one and leaves the stored one alone", () => {
  assert.deepEqual(checkCodeToSave("", null), { message: EMPTY, ok: false });
  assert.deepEqual(checkCodeToSave("1234-AC", "1234-AB"), { ok: true, trackingCode: "1234-AC" });
  assert.deepEqual(checkCodeToSave("1234-AB", "1234-AB"), { ok: true, trackingCode: undefined });
});
