import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { OrderReturn, ReturnOptions } from "./_api.types";
import type { OrderReturnsOptions } from "./returns.feature.client";

import { OrderReturnsSection } from "./_returns-section.comp.client";

const options: ReturnOptions = {
  acceptedReasons: ["defect"],
  conditionText: "کالا باید استفاده‌نشده باشد.",
  deadline: "2027-01-02T20:29:59.999Z",
  items: [
    {
      id: 4,
      refusal: null,
      returnableQuantity: 2,
      title: "کلاه",
      variantTitle: "آبی",
    },
  ],
  refusal: null,
};

const request: OrderReturn = {
  closedAt: null,
  createdAt: "2026-12-26T08:00:00.000Z",
  decidedAt: null,
  description: "دوخت باز است",
  id: 9,
  item: { id: 4, title: "کلاه", variantTitle: "آبی" },
  outcome: null,
  photoIds: [31],
  quantity: 1,
  reason: "defect",
  staffReply: null,
  status: "pending",
};

function render(
  order: Partial<OrderReturnsOptions["order"]>,
  initialOptions: null | ReturnOptions = options,
) {
  return renderToStaticMarkup(
    <OrderReturnsSection
      initialOptions={initialOptions}
      order={{ availableActions: [], id: 7, returns: [], ...order }}
      refreshOrder={async () => undefined}
    />,
  );
}

test("the request is offered with its deadline only while the order allows it", () => {
  const offered = render({ availableActions: ["request-return"] });

  assert.match(offered, /<button/);
  assert.match(offered, /۱۲ دی ۱۴۰۵/);
  assert.doesNotMatch(
    render({}, { ...options, refusal: "window-ended" }),
    /<button/,
  );
});

test("the offer stands even when the options could not be read with the page", () => {
  assert.match(
    render({ availableActions: ["request-return"] }, null),
    /<button/,
  );
});

test("an ended window has a short reason, and a shop without returns leaves nothing behind", () => {
  assert.match(
    render({}, { ...options, refusal: "window-ended" }),
    /۱۲ دی ۱۴۰۵/,
  );
  assert.equal(render({}, { ...options, refusal: "disabled" }), "");
  assert.equal(render({}, null), "");
});

test("a request shows its status, the words of both sides, the outcome and its photos", () => {
  const html = render({
    returns: [
      {
        ...request,
        outcome: "کالا عوض شد",
        staffReply: "کالا را پس بفرستید",
        status: "closed",
      },
    ],
  });

  for (const text of [
    "بسته‌شده",
    "دوخت باز است",
    "کالا را پس بفرستید",
    "کالا عوض شد",
  ])
    assert.ok(html.includes(text), text);
  assert.match(html, /href="[^"]*\/returns\/photos\/31"/);
});

test("the section is the target of the notification link", () => {
  assert.match(render({ returns: [request] }), /<section[^>]*id="returns"/);
});

test("options that refuse a return promise no deadline beside the button", () => {
  assert.doesNotMatch(
    render(
      { availableActions: ["request-return"] },
      { ...options, refusal: "window-ended" },
    ),
    /۱۲ دی ۱۴۰۵/,
  );
});
