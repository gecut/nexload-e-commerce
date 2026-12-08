import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { ReviewSummary } from "./_summary.comp.client";

const noop = () => {};

test("the summary shows the server average with one decimal and the approved count", () => {
  const html = renderToStaticMarkup(
    <ReviewSummary
      onWriteReview={noop}
      rating={{ average: 4.3, count: 3 }}
      totalItems={12}
    />,
  );

  assert.ok(html.includes("۴٫۳"));
  assert.ok(html.includes("بر اساس ۳ دیدگاه"));
  assert.ok(html.includes("۱۲ نظر"));
});

test("the summary shows no rating when the server sends none, and says there are no reviews yet", () => {
  const html = renderToStaticMarkup(
    <ReviewSummary onWriteReview={noop} rating={null} totalItems={0} />,
  );

  assert.ok(!html.includes("از ۵"));
  assert.ok(!html.includes("بر اساس"));
  assert.ok(html.includes("هنوز نظری ثبت نشده است"));
});

test("the summary has one write action and no eyebrow", () => {
  const html = renderToStaticMarkup(
    <ReviewSummary onWriteReview={noop} rating={null} totalItems={0} />,
  );

  assert.equal(html.match(/نوشتن نظر/g)?.length, 1);
  assert.ok(!html.includes("۰ نظر"));
});
