import assert from "node:assert/strict";
import test from "node:test";

import { refundDestinationInputSchema } from "./refund-destination";

test("a Sheba typed with Persian digits and spaces is stored in canonical form", () => {
  const parsed = refundDestinationInputSchema.parse({ holderName: "  مریم رضایی ", sheba: "IR۵۸ ۰۵۴۰ ۱۰۵۱ ۸۰۰۲ ۱۲۷۳ ۱۱۳۰ ۰۷", });
  assert.deepEqual(parsed, { holderName: "مریم رضایی", sheba: "IR580540105180021273113007", });
});

test("a card number typed with Arabic digits and dashes is stored in canonical form", () => {
  assert.equal(refundDestinationInputSchema.parse({ cardNumber: "٦٠٣٧-٩٩٧٥-٠٠٠٠-٠٠٠٦", holderName: "مریم رضایی", }).cardNumber, "6037997500000006");
});

test("a destination needs exactly one of Sheba and card", () => {
  assert.equal(refundDestinationInputSchema.safeParse({ holderName: "مریم رضایی", }).success, false);
  assert.equal(refundDestinationInputSchema.safeParse({ cardNumber: "6037997500000006", holderName: "مریم رضایی", sheba: "IR580540105180021273113007", }).success, false);
});

test("a card number with a wrong check digit is refused", () => {
  assert.equal(refundDestinationInputSchema.safeParse({ cardNumber: "6037997500000007", holderName: "مریم رضایی", }).success, false);
});

test("an empty holder name is refused with a Persian message", () => {
  const parsed = refundDestinationInputSchema.safeParse({ cardNumber: "6037997500000006", holderName: " ", });

  assert.ok(!parsed.success);
  assert.deepEqual(parsed.error.issues.map((issue) => issue.message), ["نام صاحب حساب را وارد کنید (حداقل ۲ نویسه)."]);
});
