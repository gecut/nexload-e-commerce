import type { CustomOrderSummary } from "@repo/contracts/custom-orders";

import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { CustomOrdersPage } from "./list.page.client";

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};

const sampleOrder: CustomOrderSummary = {
  availableActions: ["pay-deposit"],
  createdAt: "2026-12-01T10:00:00.000Z",
  depositAmount: 6_000_000,
  depositDeadline: "2026-12-02T10:00:00.000Z",
  fabricTitle: "کتان ضخیم",
  id: 42,
  modelTitle: "کلاه بیسبالی",
  number: "NXC-00000042",
  orderTotal: 20_000_000,
  status: "awaiting-deposit",
  totalQuantity: 100,
};

test("empty list renders the EmptyState link to /custom-order", () => {
  const html = renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <CustomOrdersPage
        initial={{
          items: [],
          page: 1,
          totalItems: 0,
          totalPages: 0,
        }}
      />
    </AppRouterContext.Provider>,
  );

  assert.match(html, /هنوز سفارش اختصاصی ندارید/);
  assert.match(html, /شروع سفارش اختصاصی/);
  assert.match(html, /href="\/custom-order"/);
});

test("filled list renders order number, model, quantity, status chip and total", () => {
  const html = renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <CustomOrdersPage
        initial={{
          items: [sampleOrder],
          page: 1,
          totalItems: 1,
          totalPages: 1,
        }}
      />
    </AppRouterContext.Provider>,
  );

  assert.match(html, /href="\/profile\/custom-orders\/42"/);
  assert.match(html, /NXC-00000042/);
  assert.match(html, /کلاه بیسبالی/);
  assert.match(html, /، (<!-- -->)?۱۰۰(<!-- -->)? عدد/);
  assert.match(html, /در انتظار پرداخت بیعانه/);
  assert.match(html, /۲۰٬۰۰۰٬۰۰۰ تومان/);
});
