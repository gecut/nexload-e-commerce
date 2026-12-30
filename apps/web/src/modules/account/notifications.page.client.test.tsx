import assert from "node:assert/strict";
import test from "node:test";

import { refusal } from "@test/run-feature";
import { runLook } from "@test/run-look";
import { renderToStaticMarkup } from "react-dom/server";

import type { NotificationsResult } from "./profile.types";

import { NotificationsPage } from "./notifications.page.client";

const markOne = "علامت‌گذاری به عنوان خوانده‌شده";

const list = (body: string, readAt: Array<null | string> = [null]): NotificationsResult => ({
  items: readAt.map((at, index) => ({
    actionUrl: "/profile/orders/7",
    body,
    createdAt: "2026-12-20T08:00:00.000Z",
    id: index + 1,
    orderId: 7,
    readAt: at,
    routeKey: "order-detail",
    title: "سفارش شما ارسال شد",
    type: "order-shipped",
  })),
  page: 1,
  pageSize: 10,
  totalItems: readAt.length,
  totalPages: 1,
});

const render = (body: string) => renderToStaticMarkup(<NotificationsPage initial={list(body)} />);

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

test("a notification that was read keeps the place of the keyboard, not the button that reads all", async () => {
  const page = await runLook(<NotificationsPage initial={list("متن", [null, null])} />, {
    answers: { "GET /notifications": list("متن", ["2026-12-21T08:00:00.000Z", null]), "POST /notifications/1/read": { success: true } },
  });

  await page.act(() => page.button(markOne).focus());
  await page.press(markOne);

  assert.equal(document.activeElement, document.querySelector("li"));
  await page.close();
});

test("a session that ended while a notification was read leads to the sign-in and keeps the list", async () => {
  const page = await runLook(<NotificationsPage initial={list("متن")} />, {
    answers: { "POST /notifications/1/read": refusal(401, "UNAUTHORIZED", "ابتدا وارد شوید.") },
  });

  await page.press(markOne);

  assert.ok(document.querySelector('a[href="/auth"]'));
  assert.ok(page.button(markOne));
  await page.close();
});
