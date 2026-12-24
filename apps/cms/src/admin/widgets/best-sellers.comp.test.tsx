import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { createWidgetProps, renderCard } from "../../../test/dashboard-fixtures";
import { BestSellersWidget } from "./best-sellers.comp";

const textOf = (html: string) => html.replace(/<[^>]*>/gu, "|").replace(/\|+/gu, "|");

const databaseWith = (rows: object[]) => ({ db: { drizzle: { execute: async () => ({ rows }) } } });

void test("an employee who asks for the card by its slug gets nothing, no read and no log line", async () => {
  const capture = captureLogs("cms", "trace");
  let calls = 0;
  const payload = { db: { drizzle: { execute: async () => { calls += 1; } } } };

  assert.equal(await BestSellersWidget(createWidgetProps("employee", payload)), null);
  assert.equal(calls, 0);
  assert.equal(capture.lines.length, 0);
});

void test("a row names product and model with the pieces sold", async () => {
  const rows = [
    { product: "کلاه نقاب‌دار", quantity: "34", title: "مشکی", variantId: "7" },
    { product: "کلاه باکت", quantity: "1200", title: "کرم", variantId: "9" },
  ];
  const html = renderCard(await BestSellersWidget(createWidgetProps("admin", databaseWith(rows))));

  assert.equal(
    textOf(html),
    "|پرفروش‌های ۳۰ روز گذشته|کلاه نقاب‌دار|مشکی|۳۴ عدد|کلاه باکت|کرم|۱٬۲۰۰ عدد|",
  );
});

void test("without a sale the card says so", async () => {
  const html = renderCard(await BestSellersWidget(createWidgetProps("admin", databaseWith([]))));

  assert.equal(textOf(html), "|پرفروش‌های ۳۰ روز گذشته|در ۳۰ روز گذشته فروشی ثبت نشده است.|");
  assert.doesNotMatch(html, /NaN|undefined|<ul/u);
});

void test("a failed read leaves the title and one sentence, and one log line", async () => {
  const capture = captureLogs("cms", "trace");
  const payload = { db: { drizzle: { execute: () => Promise.reject(new Error("table locked")) } } };
  const html = renderCard(await BestSellersWidget(createWidgetProps("admin", payload)));

  assert.equal(textOf(html), "|پرفروش‌های ۳۰ روز گذشته|این بخش خوانده نشد. صفحه را دوباره باز کنید.|");
  assert.deepEqual(capture.records().map(({ event, widget }) => [event, widget]), [
    ["admin.widget.failed", "best-sellers"],
  ]);
});
