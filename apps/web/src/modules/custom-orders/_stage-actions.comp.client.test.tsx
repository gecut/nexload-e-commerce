import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CustomOrderStageActions } from "./_stage-actions.comp.client";

const noop = () => undefined;

test("the review step ends in a link to the contact form with the subject", () => {
  const markup = renderToStaticMarkup(
    <CustomOrderStageActions
      canContinue
      onBack={noop}
      onNext={noop}
      showBack
      stage="review"
    />,
  );

  assert.match(
    markup,
    /href="\/contact\?subject=%D8%AF%D8%B1%D8%AE%D9%88%D8%A7%D8%B3%D8%AA%20%D8%B3%D9%81%D8%A7%D8%B1%D8%B4%20%D8%A7%D8%AE%D8%AA%D8%B5%D8%A7%D8%B5%DB%8C"/,
  );
  assert.ok(markup.includes("ارسال درخواست"));
  assert.ok(markup.includes("بازگشت"));
});

test("the review step no longer claims to record a demo request", () => {
  const markup = renderToStaticMarkup(
    <CustomOrderStageActions
      canContinue
      onBack={noop}
      onNext={noop}
      showBack
      stage="review"
    />,
  );

  assert.ok(!markup.includes("ثبت درخواست نمایشی"));
  assert.ok(!markup.includes("درخواست نمایشی ثبت شد"));
});

test("an earlier step keeps the continue button and no contact link", () => {
  const markup = renderToStaticMarkup(
    <CustomOrderStageActions
      canContinue
      onBack={noop}
      onNext={noop}
      showBack={false}
      stage="start"
    />,
  );

  assert.ok(markup.includes("ادامه"));
  assert.ok(!markup.includes("/contact"));
});
