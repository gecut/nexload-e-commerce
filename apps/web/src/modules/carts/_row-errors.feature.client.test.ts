import assert from "node:assert/strict";
import test from "node:test";

import { cartRowErrorsAfter } from "./_row-errors.feature.client";

test("a failed row change records its message under the row", () => {
  assert.deepEqual(
    cartRowErrorsAfter({}, 5, {
      message: "درخواست با وضعیت فعلی سازگار نیست.",
      ok: false,
    }),
    {
      "5": "درخواست با وضعیت فعلی سازگار نیست.",
    },
  );
});

test("an accepted row change clears only that row's message", () => {
  assert.deepEqual(
    cartRowErrorsAfter({ "5": "خطا", "6": "خطا" }, 5, { ok: true }),
    { "6": "خطا" },
  );
});
