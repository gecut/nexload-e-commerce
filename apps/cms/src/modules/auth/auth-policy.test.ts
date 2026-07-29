import assert from "node:assert/strict";
import test from "node:test";

import { normalizeIranianPhone } from "./auth-policy";

test("normalizes supported Iranian mobile formats", () => {
  assert.equal(normalizeIranianPhone("+98 912 000 0000"), "+989120000000");
  assert.equal(normalizeIranianPhone("۰۰۹۸۹۱۲۰۰۰۰۰۰۰"), "+989120000000");
  assert.equal(normalizeIranianPhone("09120000000"), "+989120000000");
});

test("rejects invalid phone values", () => {
  assert.throws(
    () => normalizeIranianPhone("12345"),
    /شماره همراه معتبر نیست/u,
  );
});
