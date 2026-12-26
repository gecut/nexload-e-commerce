import assert from "node:assert/strict";
import test from "node:test";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";

import { operationErrorText } from "./operation-error-text.util";

const UNNAMED = "انجام نشد. دوباره تلاش کنید؛ اگر باز هم نشد، به مسئول فنی سایت خبر دهید.";
const WRONG_INPUT = "بخشی از اطلاعات خالی یا نادرست است. دوباره بررسی کنید.";

const refusal = (code: string) => new CMSOperationError({ code, defined: true, message: "متن قرارداد", status: 400 });

test("each code of the operations has its own sentence, not the message of the contract", () => {
  const texts = {
    BAD_REQUEST: WRONG_INPUT,
    CONFLICT: "انجام نشد؛ وضعیت این سفارش عوض شده است. دوباره نگاه کنید.",
    FORBIDDEN: "شما اجازه این کار را ندارید. از مدیر بخواهید انجام دهد.",
    NOT_FOUND: "این مورد پیدا نشد؛ شاید حذف شده باشد.",
    RATE_LIMITED: "کمی صبر کنید و دوباره تلاش کنید.",
    UNAUTHORIZED: "از پنل خارج شده‌اید. دوباره وارد شوید.",
  };

  for (const [code, text] of Object.entries(texts)) assert.equal(operationErrorText(refusal(code)), text, code);
});

test("a deed with its own sentence for a conflict gets that one, and only for a conflict", () => {
  assert.equal(operationErrorText(refusal("CONFLICT"), "لغو نشد."), "لغو نشد.");
  assert.equal(operationErrorText(refusal("BAD_REQUEST"), "لغو نشد."), WRONG_INPUT);
});

test("an input that the client itself refuses reads like one that the server refuses", () => {
  assert.equal(operationErrorText(refusal("INPUT_VALIDATION_FAILED")), WRONG_INPUT);
});

test("every other failure has the sentence without a name", () => {
  for (const error of [new Error("x"), refusal("INTERNAL_SERVER_ERROR"), refusal("TIMEOUT"), null]) {
    assert.equal(operationErrorText(error), UNNAMED);
  }
});

test("a deed with its own sentence for a failure without a name gets that one, and only for such a failure", () => {
  assert.equal(operationErrorText(new Error("x"), undefined, "معلوم نیست."), "معلوم نیست.");
  assert.equal(operationErrorText(refusal("TIMEOUT"), undefined, "معلوم نیست."), "معلوم نیست.");
  assert.equal(operationErrorText(refusal("BAD_REQUEST"), undefined, "معلوم نیست."), WRONG_INPUT);
});
