import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { customOrderStageCopy, CustomOrderStepList } from "./_step-list.comp.client";

test("the stepper marks four steps and the current one", () => {
  const html = renderToStaticMarkup(<CustomOrderStepList current="matrix" onGoTo={() => {}} />);

  assert.equal(html.match(/<li/g)?.length, 4);
  assert.match(html, /aria-current="step"[^>]*>(?:(?!<\/li>).)*رنگ و سایز/s);
  assert.match(html, /<button[^>]*>(?:(?!<\/button>).)*کلاه/s);
  assert.doesNotMatch(html, /<button[^>]*>(?:(?!<\/button>).)*طرح/s);
  assert.match(html, /مرحلهٔ ۲ از ۴ · رنگ و سایز/);
});

test("each step heading is a polite request", () => {
  assert.equal(customOrderStageCopy.base.question, "کلاه خود را انتخاب کنید");
  assert.equal(customOrderStageCopy.matrix.question, "رنگ و سایزها را مشخص کنید");
  assert.equal(customOrderStageCopy.placements.question, "طرح کلاه را مشخص کنید");
  assert.equal(customOrderStageCopy.review.question, "سفارش را بازبینی و پرداخت کنید");
});
