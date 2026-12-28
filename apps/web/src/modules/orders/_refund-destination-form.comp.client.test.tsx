import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { checkedRadioValues, radioInputs } from "@/shared/lib";

import type { OrderRefund } from "./_refund-list.comp";

import { RefundDestinationForm } from "./_refund-destination-form.comp.client";

// Literal fixtures: the form reads only the order detail contract.
const pendingRefund: OrderRefund = {
  amount: 120000,
  cause: "order-cancelled",
  hasDestination: false,
  id: 31,
  status: "pending",
  transferReference: null,
  transferredAt: null,
};

function render(refunds: OrderRefund[]) {
  return renderToStaticMarkup(
    <RefundDestinationForm
      onSubmitted={async () => {}}
      orderId={7}
      refunds={refunds}
    />,
  );
}

test("no pending refund without a destination renders nothing", () => {
  assert.equal(render([{ ...pendingRefund, hasDestination: true }]), "");
});

test("the account kind has one radio input per option, Sheba checked", () => {
  const html = render([pendingRefund]);

  assert.equal(radioInputs(html).length, 2);
  assert.deepEqual(checkedRadioValues(html), ["sheba"]);
});

test("each radio stands beside its label, inside one press target", () => {
  const targets =
    render([pendingRefund]).match(
      /<label [^>]*data-slot="radio-content"[^>]*>[\s\S]*?<\/label>/g,
    ) ?? [];

  assert.equal(targets.length, 2);
  for (const target of targets)
    assert.match(target, /data-slot="radio-control"/);
});

test("both required fields carry the shared required mark", () => {
  const html = render([pendingRefund]);

  assert.equal(html.match(/<span class="sr-only">الزامی<\/span>/g)?.length, 2);
});

test("the account value is typed left to right", () => {
  const html = render([pendingRefund]);

  assert.match(html, /<input[^>]*name="refund-destination-value"[^>]*>/);
  assert.match(html, /<input[^>]*dir="ltr"[^>]*>/);
});

test("the form uses the type scale, not a raw text size", () => {
  const html = render([pendingRefund]);

  assert.ok(html.includes("type-body"));
  assert.ok(!/\btext-sm\b/.test(html));
});

test("the fields and the submit button sit in one form, so Enter in a field submits", () => {
  const html = render([pendingRefund]);
  const form = /<form[^>]*>[\s\S]*<\/form>/.exec(html)?.[0] ?? "";

  assert.match(form, /name="refund-destination-value"/);
  assert.match(form, /name="refund-destination-holder"/);
  assert.match(form, /<button[^>]*type="submit"[^>]*>[\s\S]*ثبت اطلاعات حساب/);
});
