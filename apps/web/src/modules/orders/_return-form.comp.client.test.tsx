import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { radioInputs } from "@/shared/lib";

import type { ReturnOptions } from "./_api.types";

import { ReturnForm } from "./_return-form.comp.client";

const item = (
  id: number,
  title: string,
  returnableQuantity: number,
): ReturnOptions["items"][number] => ({
  id,
  refusal: returnableQuantity === 0 ? "excluded-category" : null,
  returnableQuantity,
  title,
  variantTitle: "",
});

const options: ReturnOptions = {
  acceptedReasons: ["defect", "size"],
  conditionText: "کالا باید استفاده‌نشده باشد.",
  deadline: "2027-01-02T20:29:59.999Z",
  items: [item(1, "کلاه", 1), item(2, "شال", 1), item(3, "جوراب", 0)],
  refusal: null,
};

const render = (next: Partial<ReturnOptions> = {}) =>
  renderToStaticMarkup(
    <ReturnForm
      context={{
        knownReturnIds: [],
        onOutdated: async () => true,
        onSent: async () => undefined,
        onUnanswered: () => undefined,
        orderId: 7,
        unanswered: null,
      }}
      onClose={() => undefined}
      options={{ ...options, ...next }}
    />,
  );

test("the conditions and the deadline come before the first question", () => {
  const html = render();
  const firstField = html.search(/<input|<textarea/);

  assert.ok(html.indexOf("کالا باید استفاده‌نشده باشد.") < firstField);
  assert.ok(html.indexOf("۱۲ دی ۱۴۰۵") < firstField);
});

test("only the items that can go back are choices; the others say why not", () => {
  const html = render();

  assert.equal(radioInputs(html).length, 2);
  assert.match(html, /جوراب/);
});

test("a single item is stated, not asked, and one unit needs no quantity", () => {
  const html = render({ items: [item(1, "کلاه", 1)] });

  assert.equal(radioInputs(html).length, 0);
  assert.match(html, /کلاه/);
  assert.doesNotMatch(html, /افزایش تعداد/);
  assert.match(render({ items: [item(1, "کلاه", 3)] }), /افزایش تعداد/);
});
