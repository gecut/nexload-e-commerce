import assert from "node:assert/strict";
import test from "node:test";

import { reviewBodyError } from "./_review-body-error";

test("a body shorter than three characters after trimming has an error", () => {
  assert.equal(
    reviewBodyError("  خو  "),
    "لطفاً تجربه خرید خود را کامل‌تر بنویسید (حداقل ۳ نویسه).",
  );
});

test("a body of three characters has no error", () => {
  assert.equal(reviewBodyError("خوب"), undefined);
});
