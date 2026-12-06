import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { OrdersPage } from "./list.page.client";

// Literal fixture: one page of the orders list contract.
const initial = {
  items: [
    {
      availableActions: [],
      createdAt: "2026-12-04T10:00:00.000Z",
      finalAmount: 1_250_000,
      id: 987,
      number: "NX-1405-0042",
      status: "shipped" as const,
    },
  ],
  page: 1,
  totalItems: 11,
  totalPages: 2,
};

test("the order list is a named focus target for a page change", () => {
  const html = renderToStaticMarkup(<OrdersPage initial={initial} />);

  assert.match(html, /<ul [^>]*aria-label="فهرست سفارش‌ها"[^>]*tabindex="-1"/);
});

test("the order list keeps the focus ring when a page change focuses it", () => {
  const html = renderToStaticMarkup(<OrdersPage initial={initial} />);

  assert.doesNotMatch(html, /<ul [^>]*outline-none/);
});
