import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { OrderListRow } from "./_order-list-row";

// Literal fixture: the row reads only the order summary contract.
const order = {
  availableActions: [],
  createdAt: "2026-12-04T10:00:00.000Z",
  finalAmount: 1_250_000,
  id: 987,
  number: "NX-1405-0042",
  status: "shipped" as const,
};

test("the row shows the order number left-to-right, never the database id", () => {
  const html = renderToStaticMarkup(<OrderListRow order={order} />);

  assert.match(html, /dir="ltr"[^>]*>(<span[^>]*>)?NX-1405-0042/);
  assert.ok(!html.includes("#987"));
  assert.ok(html.includes('href="/profile/orders/987"'));
});

test("the row shows the Jalali date, the final amount and the status", () => {
  const html = renderToStaticMarkup(<OrderListRow order={order} />);

  assert.ok(html.includes("آذر"));
  assert.ok(html.includes("۱۴۰۵"));
  assert.ok(html.includes("۱٬۲۵۰٬۰۰۰"));
  assert.ok(html.includes("ارسال‌شده"));
});
