import assert from "node:assert/strict";
import test from "node:test";

import { rowErrorsAfter } from "./_cart-row-errors";

test("a failed row change records its message under the row", () => {
  assert.deepEqual(rowErrorsAfter({}, 5, { message: "درخواست با وضعیت فعلی سازگار نیست.", ok: false }), {
    "5": "درخواست با وضعیت فعلی سازگار نیست.",
  });
});

test("an accepted row change clears only that row's message", () => {
  assert.deepEqual(rowErrorsAfter({ "5": "خطا", "6": "خطا" }, 5, { ok: true }), { "6": "خطا" });
});
