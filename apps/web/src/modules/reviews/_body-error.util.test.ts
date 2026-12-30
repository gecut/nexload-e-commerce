import assert from "node:assert/strict";
import test from "node:test";

import { reviewBodyError } from "./_body-error.util";

test("a body shorter than three characters after trimming has an error", () => {
  assert.equal(
    reviewBodyError("  خو  "),
    "لطفاً تجربه خرید خود را کامل‌تر بنویسید (حداقل ۳ نویسه).",
  );
});

test("a body of three characters has no error", () => {
  assert.equal(reviewBodyError("خوب"), undefined);
});

test("a body over 4000 characters has an error; the spaces around it do not count", () => {
  assert.equal(reviewBodyError("a".repeat(4001)), "متن دیدگاه حداکثر ۴٬۰۰۰ نویسه است.");
  assert.equal(reviewBodyError(` ${"a".repeat(4000)} `), undefined);
});
