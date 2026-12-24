import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { createWidgetProps, renderCard, textOf } from "../../../test/dashboard-fixtures";
import { IncomeWidget } from "./income.comp";

/**
 * A database that answers a statement with one row, in which every column has this text, and the ones of returned money
 * the second one. PostgreSQL sends sums as text.
 */
const databaseWith = (value: string, returned = value) => ({
  db: {
    drizzle: {
      execute: async () => ({
        rows: [new Proxy({}, { get: (_, column) => (String(column).startsWith("returned_") ? returned : value) })],
      }),
    },
  },
});

void test("an employee who asks for the card by its slug gets nothing, no read and no log line", async () => {
  const capture = captureLogs("cms", "trace");
  let calls = 0;
  const payload = { db: { drizzle: { execute: async () => { calls += 1; } } } };

  assert.equal(await IncomeWidget(createWidgetProps("employee", payload)), null);
  assert.equal(calls, 0);
  assert.equal(capture.lines.length, 0);
});

void test("on the first day an admin sees three zeros, and no line about returned money", async () => {
  const html = renderCard(await IncomeWidget(createWidgetProps("admin", databaseWith("0"))));

  assert.equal(
    textOf(html),
    "|دریافتی فروشگاه|پولی که مشتریان پرداخت کرده‌اند. پرداخت دیرهنگام یا با مبلغ نادرست در آن نیست.|"
    + "امروز|۰ تومان|۰ پرداخت|۷ روز گذشته|۰ تومان|۰ پرداخت|۳۰ روز گذشته|۰ تومان|۰ پرداخت|",
  );
  assert.doesNotMatch(html, /NaN|undefined|بازگشت وجه/u);
});

void test("an amount has its unit once, and returned money has a line of its own", async () => {
  const html = renderCard(await IncomeWidget(createWidgetProps("admin", databaseWith("4130000000"))));

  assert.ok(textOf(html).includes(
    "|امروز|۴٬۱۳۰٬۰۰۰٬۰۰۰ تومان|۴٬۱۳۰٬۰۰۰٬۰۰۰ پرداخت|بازگشت وجه: ۴٬۱۳۰٬۰۰۰٬۰۰۰ تومان|۷ روز گذشته|",
  ));
});

void test("a failed read leaves the title and one sentence, and one log line", async () => {
  const capture = captureLogs("cms", "trace");
  const payload = { db: { drizzle: { execute: () => Promise.reject(new Error("table locked")) } } };
  const html = renderCard(await IncomeWidget(createWidgetProps("admin", payload)));

  assert.equal(textOf(html), "|دریافتی فروشگاه|این بخش خوانده نشد. صفحه را دوباره باز کنید.|");
  assert.deepEqual(capture.records().map(({ event, widget }) => [event, widget]), [["admin.widget.failed", "income"]]);
});

void test("an answer that is no number fails the card and never shows a wrong amount", async () => {
  const capture = captureLogs("cms", "trace");
  const html = renderCard(await IncomeWidget(createWidgetProps("admin", databaseWith("?"))));

  assert.equal(textOf(html), "|دریافتی فروشگاه|این بخش خوانده نشد. صفحه را دوباره باز کنید.|");
  assert.equal(capture.lines.length, 1);
});

void test("returned money that is no number fails the card, too, and does not hide its line", async () => {
  const capture = captureLogs("cms", "trace");
  const html = renderCard(await IncomeWidget(createWidgetProps("admin", databaseWith("1000", "?"))));

  assert.equal(textOf(html), "|دریافتی فروشگاه|این بخش خوانده نشد. صفحه را دوباره باز کنید.|");
  assert.equal(capture.lines.length, 1);
});
