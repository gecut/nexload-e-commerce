import assert from "node:assert/strict";
import test from "node:test";

import { checkSettlement } from "./_settlement-check.util";

const now = new Date("2026-12-25T10:00:00.000Z");
const EMPTY_REFERENCE = "شماره پیگیری واریز را وارد کنید.";
const WRONG_DATE = "تاریخ معتبر نیست. مثلاً ۱۴۰۵/۱۰/۳۰ بنویسید.";

test("a reference without a date was transferred now", () => {
  assert.deepEqual(checkSettlement({ date: " ", reference: "8842" }, now), {
    ok: true,
    transferredAt: "2026-12-25T10:00:00.000Z",
    transferReference: "8842",
  });
});

test("the date of the example is the 20th of January at noon in Tehran", () => {
  const checked = checkSettlement({ date: "۱۴۰۵/۱۰/۳۰", reference: "8842" }, now);

  assert.equal(checked.ok && checked.transferredAt, "2027-01-20T08:30:00.000Z");
});

test("a reference with Persian digits and spaces is stored as the bank writes it", () => {
  const checked = checkSettlement({ date: "", reference: " ۸۸۴۲\u200E " }, now);

  assert.equal(checked.ok && checked.transferReference, "8842");
});

test("an empty reference and an unreadable date each say their sentence", () => {
  assert.deepEqual(checkSettlement({ date: "", reference: "  " }, now), {
    dateError: null,
    ok: false,
    referenceError: EMPTY_REFERENCE,
  });
  assert.deepEqual(checkSettlement({ date: "۱۴۰۵/۱۳/۰۱", reference: "8842" }, now), {
    dateError: WRONG_DATE,
    ok: false,
    referenceError: null,
  });
  assert.deepEqual(checkSettlement({ date: "دیروز", reference: "" }, now), {
    dateError: WRONG_DATE,
    ok: false,
    referenceError: EMPTY_REFERENCE,
  });
});
