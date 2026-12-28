import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { NotificationsResult } from "./profile.types";

import { NotificationsPage } from "./notifications.page.client";

function render(body: string) {
  const initial: NotificationsResult = {
    items: [
      {
        actionUrl: "/profile/orders/7",
        body,
        createdAt: "2026-12-20T08:00:00.000Z",
        id: 1,
        orderId: 7,
        readAt: null,
        routeKey: "order-detail",
        title: "سفارش شما ارسال شد",
        type: "order-shipped",
      },
    ],
    page: 1,
    pageSize: 10,
    totalItems: 1,
    totalPages: 1,
  };

  return renderToStaticMarkup(<NotificationsPage initial={initial} />);
}

/** The runs of the text that stay on one line. */
function wholeRuns(html: string): string[] {
  return [
    ...html.matchAll(/class="ltr-isolate"[^>]*><span[^>]*>([^<]*)</g),
  ].map((found) => found[1] ?? "");
}

test("an order number in a notification stays in one piece, in either digits", () => {
  assert.deepEqual(
    wholeRuns(render("سفارش شما ارسال شد. شماره سفارش: KBX-00001018")),
    ["KBX-00001018"],
  );
  assert.deepEqual(
    wholeRuns(render("سفارش NXC-۰۰۰۰۰۰۴۲ آماده است؛ باقی‌مانده ۱۲۰٬۰۰۰ تومان")),
    ["NXC-۰۰۰۰۰۰۴۲"],
  );
});

test("a notification without a number is plain text", () => {
  const html = render("سفارش شما تحویل داده شد.");

  assert.deepEqual(wholeRuns(html), []);
  assert.ok(html.includes(">سفارش شما تحویل داده شد.<"));
});
