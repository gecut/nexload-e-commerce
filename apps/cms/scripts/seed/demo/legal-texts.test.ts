import assert from "node:assert/strict";
import test from "node:test";

import { commercePolicyDefaults } from "@repo/schema/settings/commerce-policy";

import { parseCommercePolicy } from "@/modules/settings/commerce-policy.service";

import { returnsParagraphs } from "./legal-texts";

test("the text about sending a product back says what the settings say", () => {
  const text = returnsParagraphs(parseCommercePolicy({}).returns).join("\n");

  assert.match(text, /۷ روز/u);
  assert.match(text, /از روز تحویل/u);
  assert.ok(text.includes(commercePolicyDefaults.returns.conditionText));

  const changed = parseCommercePolicy({ returns: { acceptedReasons: ["defect"], windowDays: 14, windowStartsAt: "shipped", }, }).returns;
  const other = returnsParagraphs(changed).join("\n");

  assert.match(other, /۱۴ روز/u);
  assert.match(other, /از روز ارسال/u);
  assert.doesNotMatch(other, /پشیمان|منصرف/u);
});

test("a shop that takes nothing back says so", () => {
  assert.match(returnsParagraphs(parseCommercePolicy({ returns: { enabled: false, }, }).returns).join("\n"), /نمی‌پذیر/u);
});
