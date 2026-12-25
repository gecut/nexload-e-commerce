import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { createWidgetProps, linksOf, renderCard, textOf } from "../../../test/dashboard-fixtures";
import { readOldestOrders } from "./_oldest-orders.service";
import { OldestOrdersWidget } from "./oldest-orders.comp";

const HOUR_MS = 60 * 60_000;

type Row = { createdAt: string; customerSnapshot: object; id: number; number: string; status: string };

type FindCall = {
  collection: string;
  limit: number;
  overrideAccess: boolean;
  req: { user: unknown };
  where: { status: { in: string[] } };
};

const rowOf = (id: number, status: string, ageHours: number): Row => ({
  createdAt: new Date(Date.now() - ageHours * HOUR_MS).toISOString(),
  customerSnapshot: { firstName: "مریم", lastName: "احمدی", phone: "+989120000000" },
  id,
  number: `NX-${id}`,
  status,
});

/** A database with these rows, which answers with the oldest ones of the statuses it is asked for. */
function databaseWith(rows: Record<string, Row[]>) {
  const calls: FindCall[] = [];
  const payload = {
    find: async (call: FindCall) => {
      calls.push(call);

      const docs = (rows[call.collection] ?? [])
        .filter(({ status }) => call.where.status.in.includes(status))
        .sort((first, second) => first.createdAt.localeCompare(second.createdAt))
        .slice(0, call.limit);

      return { docs };
    },
  };

  return { calls, payload };
}

void test("only orders that wait for staff are read, with the rights of the person and on no shared request", async () => {
  const { calls, payload } = databaseWith({});
  const { req } = createWidgetProps("employee", payload);

  assert.deepEqual(await readOldestOrders(req), []);
  assert.deepEqual(
    Object.fromEntries(calls.map(({ collection, where }) => [collection, where.status.in])),
    {
      "custom-orders": ["deposit-paid", "design-review", "ready-to-ship"],
      orders: ["paid", "processing"],
    },
  );
  for (const call of calls) {
    assert.equal(call.overrideAccess, false);
    assert.equal(call.req.user, req.user);
    // The cards share the request of the page at the same time, and Payload writes to the one it gets.
    assert.notEqual(call.req, req);
  }
});

void test("the rows of both lists come back mixed, oldest first, five at most", async () => {
  const { payload } = databaseWith({
    "custom-orders": [
      rowOf(1, "ready-to-ship", 1),
      rowOf(2, "design-review", 50),
      rowOf(3, "deposit-paid", 30),
      rowOf(4, "in-production", 900),
    ],
    orders: [rowOf(1, "paid", 2), rowOf(2, "processing", 40), rowOf(3, "paid", 60), rowOf(4, "shipped", 900)],
  });
  const orders = await readOldestOrders(createWidgetProps("employee", payload).req);

  assert.deepEqual(orders.map(({ collection, id, queueTitle }) => [collection, id, queueTitle]), [
    ["orders", 3, "سفارش تازه"],
    ["custom-orders", 2, "طرح در حال بررسی"],
    ["orders", 2, "سفارش در حال آماده‌سازی"],
    ["custom-orders", 3, "سفارش اختصاصی تازه"],
    ["orders", 1, "سفارش تازه"],
  ]);
  assert.equal(orders[0]?.buyer, "مریم احمدی");
  assert.equal(orders[0].number, "NX-3");
});

void test("a row says who waits since when, and opens the order", async () => {
  const { payload } = databaseWith({
    "custom-orders": [rowOf(7, "ready-to-ship", 1)],
    orders: [rowOf(5, "paid", 72)],
  });
  const html = renderCard(await OldestOrdersWidget(createWidgetProps("employee", payload)));

  assert.match(html, /<h2[^>]*>قدیمی‌ترین سفارش‌های منتظر<\/h2>/u);
  assert.deepEqual(linksOf(html), [
    { href: "/admin/collections/orders/5", text: "NX-5 مریم احمدی سفارش تازه ثبت سفارش: ۳ روز پیش" },
    {
      href: "/admin/collections/custom-orders/7",
      text: "NX-7 مریم احمدی سفارش اختصاصی آماده ارسال ثبت سفارش: ۱ ساعت پیش",
    },
  ]);
});

void test("without a waiting order the card says so", async () => {
  const html = renderCard(await OldestOrdersWidget(createWidgetProps("admin", databaseWith({}).payload)));

  assert.ok(html.includes("سفارشی منتظر رسیدگی نیست."));
  assert.deepEqual(linksOf(html), []);
});

void test("a failed read leaves the title and one sentence, and one log line", async () => {
  const capture = captureLogs("cms", "trace");
  const payload = { find: () => Promise.reject(new Error("table locked")) };
  const html = renderCard(await OldestOrdersWidget(createWidgetProps("employee", payload)));

  assert.equal(
    textOf(html),
    "|قدیمی‌ترین سفارش‌های منتظر|این بخش خوانده نشد. صفحه را دوباره باز کنید.|",
  );
  assert.deepEqual(capture.records().map(({ event, widget }) => [event, widget]), [
    ["admin.widget.failed", "oldest-orders"],
  ]);
});

void test("a person who may not read orders gets no card, no read and no log line", async () => {
  const capture = captureLogs("cms", "trace");
  const { calls, payload } = databaseWith({ orders: [rowOf(1, "paid", 1)] });
  const props = { ...createWidgetProps("employee", payload), permissions: { collections: {} } };

  assert.equal(await OldestOrdersWidget(props), null);
  assert.equal(calls.length, 0);
  assert.equal(capture.lines.length, 0);
});
