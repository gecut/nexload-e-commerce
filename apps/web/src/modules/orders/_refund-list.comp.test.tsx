import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { OrderRefund } from "./_api.types";

import { RefundList } from "./_refund-list.comp";

// Literal fixtures: the list reads only the order detail contract.
const pendingRefund: OrderRefund = {
  amount: 120000,
  cause: "order-cancelled",
  hasDestination: false,
  id: 31,
  status: "pending",
  transferReference: null,
  transferredAt: null,
};

test("an order with no refunds renders nothing", () => {
  assert.equal(renderToStaticMarkup(<RefundList refunds={[]} />), "");
});

test("a pending refund shows its amount in toman and the pending status", () => {
  const html = renderToStaticMarkup(<RefundList refunds={[pendingRefund]} />);

  assert.ok(html.includes("۱۲۰٬۰۰۰"));
  assert.ok(html.includes("در انتظار بازگشت وجه"));
});

test("a rejected refund shows the rejected status", () => {
  const html = renderToStaticMarkup(
    <RefundList refunds={[{ ...pendingRefund, status: "rejected" }]} />,
  );

  assert.ok(html.includes("رد شد"));
});

test("the list uses the type scale, not a raw text size", () => {
  const html = renderToStaticMarkup(<RefundList refunds={[pendingRefund]} />);

  assert.ok(html.includes("type-body"));
  assert.ok(!/\btext-sm\b/.test(html));
});
