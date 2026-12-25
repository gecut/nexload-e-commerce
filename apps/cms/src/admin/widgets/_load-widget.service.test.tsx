import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";
import { notFound, redirect } from "next/navigation";

import { renderCard, resultAfterTimeLimit, textOf } from "../../../test/dashboard-fixtures";
import { loadWidget } from "./_load-widget.service";
import { WidgetCard } from "./widget-card.comp";

const FAILED = "این بخش خوانده نشد. صفحه را دوباره باز کنید.";

void test("a value is ready and writes no log line", async () => {
  const capture = captureLogs("cms", "trace");

  assert.deepEqual(await loadWidget("low-stock", async () => [1, 2]), { data: [1, 2], status: "ready" });
  assert.equal(capture.lines.length, 0);
});

void test("a load that throws is failed, writes one log line, and its card says so", async () => {
  const capture = captureLogs("cms", "trace");
  const result = await loadWidget("low-stock", async () => {
    throw new Error("table locked");
  });

  assert.deepEqual(result, { status: "failed" });

  const [record, ...rest] = capture.records();

  assert.equal(rest.length, 0);
  assert.ok(record);
  assert.equal(record.level, "warn");
  assert.equal(record.event, "admin.widget.failed");
  assert.equal(record.outcome, "failure");
  assert.equal(record.widget, "low-stock");
  assert.match(JSON.stringify(record.err), /table locked/u);

  const html = renderCard(<WidgetCard failed={result.status === "failed"} title="موجودی" />);

  assert.match(html, /<h2[^>]*>موجودی<\/h2>/u);
  assert.ok(html.includes(FAILED));
});

void test("a load that never answers is failed after 5 seconds, with one log line", async (context) => {
  const capture = captureLogs("cms", "trace");
  const result = await resultAfterTimeLimit(context, () => loadWidget("income", () => new Promise(() => {})));

  assert.deepEqual(result, { status: "failed" });
  assert.deepEqual(capture.records().map(({ event, level, widget }) => [event, level, widget]), [
    ["admin.widget.failed", "warn", "income"],
  ]);
});

void test("a load that throws before it returns a promise is failed, too", async () => {
  const capture = captureLogs("cms", "trace");
  const result = await loadWidget("income", () => {
    throw new Error("no database");
  });

  assert.deepEqual(result, { status: "failed" });
  assert.equal(capture.lines.length, 1);
});

void test("a page that was not found and a redirect go on to Next, without a log line", async () => {
  const capture = captureLogs("cms", "trace");

  await assert.rejects(loadWidget("income", async () => notFound()), /NEXT_HTTP_ERROR_FALLBACK;404/u);
  await assert.rejects(loadWidget("income", async () => redirect("/x")), /NEXT_REDIRECT/u);
  assert.equal(capture.lines.length, 0);
});

void test("a failed card shows only its title and the sentence", () => {
  const html = renderCard(
    <WidgetCard
      empty="خالی"
      failed
      help="راهنما"
      link={{ href: "/admin/collections/orders", label: "همه" }}
      title="سفارش‌ها"
    >
      <p>ردیف</p>
    </WidgetCard>,
  );

  assert.equal(textOf(html), `|سفارش‌ها|${FAILED}|`);
  assert.doesNotMatch(html, /<a /u);
});

void test("a card without children shows its empty sentence and keeps its link", () => {
  const link = { href: "/admin/collections/orders", label: "همه" };

  for (const children of [undefined, null, false, []]) {
    const html = renderCard(<WidgetCard empty="چیزی نیست." link={link} title="سفارش‌ها">{children}</WidgetCard>);

    assert.ok(html.includes("چیزی نیست."));
    assert.match(html, /<a [^>]*href="\/admin\/collections\/orders"/u);
  }
});

void test("a card with children shows them and its help, not the empty sentence", () => {
  const html = renderCard(<WidgetCard empty="چیزی نیست." help="راهنما" title="سفارش‌ها"><p>ردیف</p></WidgetCard>);

  assert.ok(html.includes("<p>ردیف</p>"));
  assert.ok(html.includes("راهنما"));
  assert.ok(!html.includes("چیزی نیست."));
});
