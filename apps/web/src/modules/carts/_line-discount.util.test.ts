import assert from "node:assert/strict";
import test from "node:test";

import { lineDiscountText } from "./_line-discount.util";

const line = { baseUnitPrice: 100_000, pricingSource: "base", unitPrice: 100_000 } as const;

test("a line at its normal price names no discount", () => {
  assert.equal(lineDiscountText(line), null);
});

test("a sale names the percent it takes off", () => {
  assert.equal(lineDiscountText({ ...line, pricingSource: "sale", unitPrice: 80_000 }), "۲۰٪ حراج");
});

test("a sale below one percent is still named, without a percent of zero", () => {
  assert.equal(lineDiscountText({ ...line, pricingSource: "sale", unitPrice: 99_600 }), "حراج");
});

test("a quantity price names its own reason", () => {
  assert.equal(lineDiscountText({ ...line, pricingSource: "tier", unitPrice: 70_000 }), "۳۰٪ تخفیف تعداد");
});
