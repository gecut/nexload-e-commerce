import assert from "node:assert/strict";
import test from "node:test";

import { checkShippingCode } from "./_shipping-code.util";

const EMPTY = "کد رهگیری را بنویسید.";

void test("a new or changed code goes along with the shipping, in its stored form", () => {
  assert.deepEqual(checkShippingCode(" ۱۲۳۴-AB ", { required: true, stored: null }), { ok: true, trackingCode: "1234-AB" });
  assert.deepEqual(checkShippingCode("1234-AC", { required: false, stored: "1234-AB" }), { ok: true, trackingCode: "1234-AC" });
});

void test("the stored code is not sent again: a colleague may have saved a newer one meanwhile", () => {
  assert.deepEqual(checkShippingCode("1234-AB", { required: true, stored: "1234-AB" }), { ok: true, trackingCode: undefined });
  assert.deepEqual(checkShippingCode(" ۱۲۳۴-AB", { required: false, stored: "1234-AB" }), { ok: true, trackingCode: undefined });
});

void test("an empty box ships only when no code is needed and none is stored", () => {
  assert.deepEqual(checkShippingCode("", { required: false, stored: null }), { ok: true, trackingCode: undefined });
  assert.deepEqual(checkShippingCode("", { required: true, stored: null }), { message: EMPTY, ok: false });
  assert.deepEqual(checkShippingCode("", { required: false, stored: "1234-AB" }), { message: EMPTY, ok: false });
});

void test("a wrong code never ships", () => {
  assert.equal(checkShippingCode("ab", { required: false, stored: null }).ok, false);
});
