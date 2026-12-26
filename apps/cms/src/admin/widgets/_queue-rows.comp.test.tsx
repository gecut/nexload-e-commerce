import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import type { QueueCount } from "@/admin/work-queues/count.service";

import { listUrl } from "@/admin/work-queues/list-url.util";
import { workQueues } from "@/admin/work-queues/queues.constants";

import {
  createStubDatabase,
  createWidgetProps,
  linksOf,
  renderCard,
  resultAfterTimeLimit,
  tonesOf,
} from "../../../test/dashboard-fixtures";
import { QueueRows } from "./_queue-rows.comp";
import { OngoingWorkWidget } from "./ongoing-work.comp";
import { WaitingWorkWidget } from "./waiting-work.comp";

const EMPTY = "فعلاً کاری منتظر شما نیست.";

/** The first waiting queues with these counts, in their order. */
const countsOf = (...counts: (number | null)[]): QueueCount[] => {
  const waiting = workQueues.filter(({ stage }) => stage === "waiting");

  return counts.map((count, index) => {
    const queue = waiting[index];

    assert.ok(queue);

    return { count, queue };
  });
};

/** A database with these rows by `collection:status`. A queue that is not named has none. */
const payloadWith = (rows: Record<string, number>) => ({
  count: async ({ collection, where }: { collection: string; where: { status: { equals: string } } }) => ({
    totalDocs: rows[`${collection}:${where.status.equals}`] ?? 0,
  }),
});

void test("a queue without work has no row, and a failed count keeps its row", () => {
  const counts = countsOf(3, 0, null);
  const html = renderCard(<QueueRows counts={counts} empty={EMPTY} stage="waiting" />);

  assert.deepEqual(linksOf(html), [
    {
      href: listUrl("order-refunds", { status: { equals: "pending" } }),
      text: "۳ بازگشت وجه در انتظار واریز",
    },
    {
      href: listUrl("orders", { status: { equals: "processing" } }),
      text: "؟ سفارش در حال آماده‌سازی تعداد خوانده نشد. فهرست را باز کنید.",
    },
  ]);
  // The sentence says it, so only the sign is hidden from a screen reader, and never a number.
  assert.deepEqual(html.match(/<span[^>]*aria-hidden[^>]*>[^<]*/gu)?.map((sign) => sign.replace(/.*>/u, "")), ["؟"]);
});

void test("only zeros give the sentence", () => {
  const html = renderCard(<QueueRows counts={countsOf(0, 0)} empty={EMPTY} stage="waiting" />);

  assert.deepEqual(linksOf(html), []);
  assert.equal(html.replace(/<[^>]*>/gu, ""), EMPTY);
});

void test("a database that gives no connection leaves a sign in every row and one log line", async (context) => {
  const capture = captureLogs("cms", "trace");
  const db = { ...createStubDatabase(), beginTransaction: () => new Promise(() => {}) };
  const props = createWidgetProps("employee", { ...payloadWith({}), db });
  const card = renderCard(await resultAfterTimeLimit(context, () => WaitingWorkWidget(props)));

  assert.ok(linksOf(card).length > 1);
  assert.ok(linksOf(card).every(({ text }) => text.startsWith("؟ ")));
  assert.deepEqual(capture.records().map(({ event }) => event), ["admin.work_queue.count_failed"]);
});

void test("each queue widget shows the rows of its own stage, and only waiting work is orange", async () => {
  const props = createWidgetProps("employee", payloadWith({ "orders:paid": 5, "orders:shipped": 4 }));
  const waiting = renderCard(await WaitingWorkWidget(props));
  const ongoing = renderCard(await OngoingWorkWidget(props));

  assert.match(waiting, /<h2[^>]*>کارهای منتظر شما<\/h2>/u);
  assert.deepEqual(linksOf(waiting).map(({ text }) => text), ["۵ سفارش تازه"]);
  assert.deepEqual(tonesOf(waiting), ["waiting"]);
  assert.match(ongoing, /<h2[^>]*>در جریان<\/h2>/u);
  assert.deepEqual(linksOf(ongoing).map(({ text }) => text), ["۴ سفارش در راه"]);
  assert.deepEqual(tonesOf(ongoing), ["neutral"]);
});

void test("on the first day each queue widget says that there is no work", async () => {
  const props = createWidgetProps("admin", payloadWith({}));

  assert.ok(renderCard(await WaitingWorkWidget(props)).includes(EMPTY));
  assert.ok(renderCard(await OngoingWorkWidget(props)).includes("فعلاً کاری در جریان نیست."));
});
