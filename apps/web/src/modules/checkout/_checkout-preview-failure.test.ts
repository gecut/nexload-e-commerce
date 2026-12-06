import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

import { previewFailure } from "./_checkout-preview-failure";

const conflict = new ORPCError("CONFLICT", { defined: true, message: "درخواست با وضعیت فعلی سازگار نیست." });

test("a rejected new discount code becomes the field's own error", () => {
  assert.deepEqual(previewFailure(conflict, { isNewDiscountCode: true }), {
    target: "discount",
    text: "این کد تخفیف معتبر نیست.",
  });
});

test("a code the preview could not find becomes the field's own error", () => {
  const notFound = new ORPCError("NOT_FOUND", { defined: true, message: "مورد درخواستی پیدا نشد." });

  assert.deepEqual(previewFailure(notFound, { isNewDiscountCode: true }), {
    target: "discount",
    text: "این کد تخفیف معتبر نیست.",
  });
});

test("a conflict without a new code stays a page message", () => {
  assert.deepEqual(previewFailure(conflict, { isNewDiscountCode: false }), {
    target: "page",
    text: "درخواست با وضعیت فعلی سازگار نیست.",
  });
});

test("a network failure while a code is tried stays a page message", () => {
  assert.deepEqual(previewFailure(new TypeError("fetch failed"), { isNewDiscountCode: true }), {
    target: "page",
    text: "ارتباط با سرویس فروشگاه برقرار نشد.",
  });
});
