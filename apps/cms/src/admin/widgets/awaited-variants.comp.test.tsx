import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { createStubDatabase, createWidgetProps, linksOf, renderCard, textOf } from "../../../test/dashboard-fixtures";
import { AwaitedVariantsWidget } from "./awaited-variants.comp";

const databaseWith = (rows: object[]) => ({ db: createStubDatabase(async () => ({ rows })) });

void test("a row names product, model and the customers who wait, and opens the model", async () => {
  const rows = [
    { id: 7, product: "ساعت مچی", title: "مشکی", waiting: "14" },
    { id: 9, product: "کیف دوشی", title: "کرم", waiting: "2" },
  ];
  const html = renderCard(await AwaitedVariantsWidget(createWidgetProps("employee", databaseWith(rows))));

  assert.deepEqual(linksOf(html), [
    { href: "/admin/collections/product-variants/7", text: "ساعت مچی مشکی ۱۴ نفر" },
    { href: "/admin/collections/product-variants/9", text: "کیف دوشی کرم ۲ نفر" },
  ]);
});

void test("when nobody waits the card says so", async () => {
  const html = renderCard(await AwaitedVariantsWidget(createWidgetProps("admin", databaseWith([]))));

  assert.equal(textOf(html), "|مشتری‌ها منتظر این مدل‌ها هستند|هیچ مشتری‌ای منتظر موجودشدن کالایی نیست.|");
});

void test("a failed read leaves the title and one sentence, and one log line", async () => {
  const capture = captureLogs("cms", "trace");
  const payload = { db: createStubDatabase(() => Promise.reject(new Error("table locked"))) };
  const html = renderCard(await AwaitedVariantsWidget(createWidgetProps("admin", payload)));

  assert.equal(
    textOf(html),
    "|مشتری‌ها منتظر این مدل‌ها هستند|این بخش خوانده نشد. صفحه را دوباره باز کنید.|",
  );
  assert.deepEqual(capture.records().map(({ event, widget }) => [event, widget]), [
    ["admin.widget.failed", "awaited-variants"],
  ]);
});

void test("who is not on the staff gets no card and no read", async () => {
  let calls = 0;
  const props = createWidgetProps("admin", { db: createStubDatabase(async () => { calls += 1; }) });

  Object.assign(props.req, { user: null });

  assert.equal(await AwaitedVariantsWidget(props), null);
  assert.equal(calls, 0);
});
