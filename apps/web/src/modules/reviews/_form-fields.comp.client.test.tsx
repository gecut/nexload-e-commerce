import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { ReviewFormFields } from "./_form-fields.comp.client";

function render(bodyError?: string) {
  return renderToStaticMarkup(
    <ReviewFormFields
      body=""
      bodyError={bodyError}
      onBodyChange={() => {}}
      onTitleChange={() => {}}
      title=""
    />,
  );
}

function labelledControlIds(html: string) {
  return [...html.matchAll(/<label[^>]*for="([^"]+)"[^>]*>/g)].map((m) => m[1]);
}

test("the title and the body each have a label tied to their control", () => {
  const html = render();
  const ids = labelledControlIds(html);

  assert.equal(ids.length, 2);
  for (const id of ids) assert.match(html, new RegExp(`<(input|textarea)[^>]*id="${id}"`));
  assert.ok(html.includes("عنوان دیدگاه (اختیاری)"));
  assert.ok(html.includes("متن دیدگاه شما"));
});

test("the body is required and the title is not", () => {
  const html = render();

  assert.match(html, /<textarea[^>]*(required|aria-required="true")/);
  assert.doesNotMatch(html, /<input[^>]*(required|aria-required="true")/);
});

test("a body error is shown with the body", () => {
  const html = render("لطفاً تجربه خرید خود را کامل‌تر بنویسید (حداقل ۳ نویسه).");

  assert.ok(html.includes("لطفاً تجربه خرید خود را کامل‌تر بنویسید (حداقل ۳ نویسه)."));
});
