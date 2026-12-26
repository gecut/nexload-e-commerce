import assert from "node:assert/strict";
import test from "node:test";

import { customOrderBounds } from "@repo/schema/custom-orders/custom-order";
import { orderBounds } from "@repo/schema/orders/order";

import { checkTrackingCode } from "./tracking-code.util";

const EMPTY = "کد رهگیری را بنویسید.";
const WRONG = "کد رهگیری باید ۳ تا ۶۴ حرف انگلیسی، عدد یا خط تیره باشد.";

test("both kinds of order have the same bounds, so one check is enough", () => {
  assert.deepEqual(orderBounds.trackingCode, customOrderBounds.trackingCode);
});

test("Persian digits become Latin, and the spaces around the code go", () => {
  assert.deepEqual(checkTrackingCode(" ۱۲۳۴-AB ", true), { code: "1234-AB", ok: true });
});

test("the invisible marks of a code copied from a messenger go", () => {
  assert.deepEqual(checkTrackingCode("\u200E1234-AB\u200F", true), { code: "1234-AB", ok: true });
});

test("an empty code is fine only when no code is needed", () => {
  assert.deepEqual(checkTrackingCode("", false), { code: "", ok: true });
  assert.deepEqual(checkTrackingCode("  ", false), { code: "", ok: true });
  assert.deepEqual(checkTrackingCode("", true), { message: EMPTY, ok: false });
  assert.deepEqual(checkTrackingCode("  ", true), { message: EMPTY, ok: false });
});

test("a code that is too short, too long or has other letters is wrong, needed or not", () => {
  for (const text of ["ab", "a".repeat(65), "کد۱۲", "12 34"]) {
    assert.deepEqual(checkTrackingCode(text, true), { message: WRONG, ok: false }, text);
    assert.deepEqual(checkTrackingCode(text, false), { message: WRONG, ok: false }, text);
  }
  assert.equal(checkTrackingCode("abc", true).ok, true);
  assert.equal(checkTrackingCode("a".repeat(64), true).ok, true);
});
