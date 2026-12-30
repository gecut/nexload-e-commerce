import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { NotificationsResult } from "./profile.types";

import { useAccountNotifications } from "./notifications.feature.client";

type Notification = NotificationsResult["items"][number];

const notification = (id: number, readAt: null | string = null): Notification => ({
  actionUrl: null,
  body: "سفارش شما تحویل داده شد.",
  createdAt: "2026-12-20T08:00:00.000Z",
  id,
  orderId: null,
  readAt,
  routeKey: null,
  title: "سفارش",
  type: "order-delivered",
}) as unknown as Notification;
const list = (page: number, ...items: Notification[]): NotificationsResult => ({ items, page, pageSize: 20, totalItems: 22, totalPages: 2 });
const read = "2026-12-21T08:00:00.000Z";

const run = (initial: NotificationsResult, answers: Record<string, unknown> = {}) => runFeature(() => useAccountNotifications(initial), { answers });
const requests = (calls: Array<{ method: string; path: string }>) => calls.map(({ method, path }) => `${method} ${path}`);

test("a notification is marked as read and the open page is read again", async () => {
  const page = await run(list(1, notification(1), notification(2)), {
    "GET /notifications": list(1, notification(1, read), notification(2)),
    "POST /notifications/1/read": { success: true },
  });

  await page.act(({ markRead }) => markRead(1));

  assert.deepEqual(requests(page.calls), ["POST /notifications/1/read", "GET /notifications?page=1&pageSize=20"]);
  assert.deepEqual(page.now.result?.items.map(({ readAt }) => readAt), [read, null]);
  assert.equal(page.now.can.markAllRead, true);
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("after all are marked as read, there is nothing left to mark", async () => {
  const page = await run(list(1, notification(1)), { "GET /notifications": list(1, notification(1, read)), "POST /notifications/read-all": { updated: 1 } });

  assert.equal(page.now.can.markAllRead, true);
  await page.act(({ markAllRead }) => markAllRead());

  assert.deepEqual(requests(page.calls), ["POST /notifications/read-all", "GET /notifications?page=1&pageSize=20"]);
  assert.equal(page.now.can.markAllRead, false);
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("a refused mark tells the reason and keeps the list", async () => {
  const refused = refusal(404, "NOT_FOUND", "اعلان پیدا نشد.");
  const page = await run(list(1, notification(1)), { "POST /notifications/1/read": refused, "POST /notifications/read-all": refused });

  await page.act(({ markRead }) => markRead(1));
  assert.deepEqual(page.now.notice, { text: "اعلان پیدا نشد.", tone: "danger" });
  assert.equal(page.now.result?.items.length, 1);
  assert.equal(page.now.isPending, false);
  await page.act(({ markAllRead }) => markAllRead());

  assert.deepEqual(requests(page.calls), ["POST /notifications/1/read", "POST /notifications/read-all"]);
  assert.deepEqual(page.now.notice, { text: "اعلان پیدا نشد.", tone: "danger" });
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("the visitor who turns two pages quickly gets the last one, also when the first answer comes later", async () => {
  const answers = new Map<string, (value: unknown) => void>();
  const page = await run(list(1, notification(1, read)), {
    "GET /notifications": ({ path }: { path: string }) => new Promise((resolve) => void answers.set(path, resolve)),
  });

  await page.act(({ showPage }) => showPage(2));
  assert.deepEqual([page.now.page, page.now.result], [2, null]);
  await page.act(({ showPage }) => showPage(1));
  await page.act(() => answers.get("/notifications?page=1&pageSize=20")?.(list(1, notification(1, read))));
  await page.act(() => answers.get("/notifications?page=2&pageSize=20")?.(list(2, notification(9, read))));

  assert.equal(page.now.page, 1);
  assert.deepEqual(page.now.result?.items.map(({ id }) => id), [1]);
  await page.close();
});

test("a page that does not load tells why", async () => {
  const page = await run(list(1, notification(1, read)), { "GET /notifications": refusal(401, "UNAUTHORIZED", "ابتدا وارد حساب شوید.") });

  await page.act(({ showPage }) => showPage(2));

  assert.equal(page.now.result, null);
  assert.deepEqual(page.now.notice, { text: "ابتدا وارد حساب شوید.", tone: "danger" });
  // The way to the sign-in depends on what happened, not on the words of the shop.
  assert.equal(page.now.needsSignIn, true);
  assert.equal(page.now.can.markAllRead, false);
  await page.close();
});

test("a notification leads to what it is about, and one without an address leads nowhere", async () => {
  const page = await run(list(1, notification(1)));

  assert.deepEqual(page.now.linkOf({ actionUrl: "/profile/orders/7", type: "return-approved" }), { href: "/profile/orders/7#returns", label: "مشاهده پاسخ" });
  assert.equal(page.now.linkOf({ actionUrl: null, type: "return-approved" }), null);
  await page.close();
});

test("a mark that ends after another page was opened leaves that page", async () => {
  let answer = (_: unknown) => {};
  const page = await run(list(1, notification(1)), {
    "GET /notifications": ({ path }: { path: string }) => (path.includes("page=2") ? list(2, notification(9, read)) : list(1, notification(1, read))),
    "POST /notifications/1/read": new Promise((resolve) => { answer = resolve; }),
  });

  await page.act(({ markRead }) => void markRead(1));
  await page.act(({ showPage }) => showPage(2));
  await page.act(() => answer({ success: true }));

  assert.equal(page.now.page, 2);
  assert.deepEqual(page.now.result?.items.map(({ id }) => id), [9]);
  await page.close();
});
