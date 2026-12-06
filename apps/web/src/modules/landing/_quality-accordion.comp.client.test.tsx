import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { QualityAccordion } from "./_quality-accordion.comp.client";

const markup = renderToStaticMarkup(<QualityAccordion />);

test("the quality list renders its four titles", () => {
  for (const title of [
    "اسکلت چهار‌پنله تاج",
    "نقاب پلیمر حافظه‌دار",
    "نوار عرق‌گیر کتان",
    "دوخت صنعتی و روزنه‌های هوا",
  ])
    assert.ok(markup.includes(title), title);
});

test("the quality list makes no measured claim", () => {
  for (const claim of ["۲۰۰ بار", "۱۰۰٪", "۶ روزنه", "۸ بخیه", "اینچ"])
    assert.ok(!markup.includes(claim), claim);
});

test("the quality list numbers its items with Persian digits", () => {
  for (const ordinal of ["۰۱", "۰۲", "۰۳", "۰۴"])
    assert.ok(markup.includes(ordinal), ordinal);
  assert.doesNotMatch(markup, />0[1-4]</);
});
